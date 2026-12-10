# City Kit — design rules for the 3D models of the World Atlas (v1, 2026-12-09)

The World Atlas (`docs/world-atlas.md`) says WHAT stands WHERE in the six cities. This page says HOW a building is modelled,
so that several sessions and agents (Claude Code, Antigravity) can build the cities in parallel and every piece fits the
others. Sample to copy: `channel/atlas/kit/models/shopfront_walkup.mjs` — its sheet: `channel/atlas/kit/preview/shopfront_walkup.png`.

**Items (kit v2, 2026-12-09):** weapons, carried things, fixtures and vehicles use the same kit, gate and sheet with joints, grips and
variants — catalog `channel/atlas/kit/items.json`, rules `docs/item-models.md`, agent brief `pipeline/atlas/ITEM_BRIEF.md`.

Status: rules + kit + gate + one approved sample. **Not yet done** (next passes, owner decides when): the block generator
that fills a lot with buildings, and the H3 engine loader (instancing, LOD switching, far camera). Until then a model is
seen through its preview sheet only.

**Phases, ownership and claiming for all agents: `docs/world-roadmap.md`.**

## 1. The idea

- A model is **code, not a mesh file**: one small ES module that draws the building with the kit's primitives. No Blender,
  no GLB, no textures. It is reviewed like code, diffed in git, and one file gives hundreds of buildings.
- A model is **parametric**: width, depth, floors, tenant and a `seed` come from outside. The same model is a café in
  Bellhaven and a bank in Ironvale.
- Colours are **palette slots**, never hex values. Each city has a theme that repaints the slots (`palette.json`), so one
  model gives six city looks.
- Every model draws itself at **three levels of detail** from the same code.
- A gate (`model-check`) checks everything a machine can check; a preview sheet shows the rest to a person.
- **A model is a family, not a template** (owner 2026-12-09, twice: "more variety, they must not look alike; not every
  shop with its name written on it"). A generic model first picks one of several architectural **styles** — whole
  different compositions (the sample has eight: classic, deco, modern, warehouse, timber, townhouse, arcade, plain) — and
  then varies inside the style. Each **city has its own mix of styles** (the generator passes `p.city`), so a Thornwood
  street is not a repainted Bellhaven street. See §6 rule 10 and §7.

**The street sheet is the real test** (`--street` → `channel/atlas/kit/preview/street_<CITY>.png`): 230 m of street,
both sides, built from every model that exists with random parameters, alleys between some buildings, street trees,
lamps, benches, bus stops, parked cars and café tables from `street_kit`, seen at eye level, from across the street and
from the air. The owner rejected three rounds of single-model sheets for four reasons — every building a box, one
building type, equal heights, no life — and all four are only visible here. A new model is judged in its own sheet AND
in a street.

Atlas lots are city BLOCKS (≈ 175 m downtown, up to 500 m elsewhere), not single buildings. A block will be filled with
several models by the block generator (tenant building at the street front, neighbours beside it, yard or parking inside).
So: **model one building or one kit of small pieces — never a whole block**, except the large and landmark groups that own
their lot.

## 2. Files

| File | What | Who edits |
|---|---|---|
| `channel/atlas/kit/kit.mjs` | the drawing API + budgets (the only thing a model may call) | atlas owner session only |
| `channel/atlas/kit/palette.json` | colour slots + 6 city themes | atlas owner session only |
| `channel/atlas/kit/wanted.json` | the 63 models the cities need, with priority | atlas owner session only |
| `channel/atlas/kit/models/<id>.mjs` | one model per file | the agent that claimed it |
| `channel/atlas/kit/preview/<id>.png` | its preview sheet (generated) | generated |

```
node pipeline/atlas/model-check.mjs --board          # what is free / wip / review / approved, and by whom
node pipeline/atlas/model-check.mjs --kinds          # valid values for meta.serves and meta.zones
node pipeline/atlas/model-check.mjs <id>             # the gate: prints only problems, exit 1 on any
node pipeline/atlas/model-check.mjs <id> --stress=300   # random sizes × seeds × every city (run it before 'review')
node pipeline/atlas/model-check.mjs <id> --seeds=1-40 --city=BEL   # what each seed picks in that city
node pipeline/atlas/model-preview.mjs <id> [--city IRV]   # the preview sheet PNG
node pipeline/atlas/model-preview.mjs --street [--city THW] [--seed 2]   # a whole street of every model that exists
node pipeline/atlas/model-preview.mjs --serve        # the same pages in a browser
```

## 3. Frame and scale

- Metres. **Y up**. Origin = centre of the footprint, on the ground (y = 0).
- **The street front faces +Z.** +X is to the right when you stand in the street and look at the front.
- `w` = size along X (frontage), `d` = size along Z (depth). The model stays inside `w × d`; only things above 2.4 m
  (awnings, eaves, cornices, signs) may reach out, at most 1.5 m.
- The figure is 1.83 m tall with a big head (0.43 m). Sizes that keep buildings in scale with it:

| Thing | Size |
|---|---|
| ground floor (shops, lobbies) | 4.0 m high |
| upper floor | 3.2 m high |
| door | ≥ 0.9 × 2.1 m; normal 1.1 × 2.3; double 1.8 × 2.4 |
| window | 1.0–1.4 wide × 1.3–1.7 high, sill 0.9–1.1 m above the floor |
| shop glass | from 0.5 m to 3.0 m above the pavement |
| awning underside | ≥ 2.6 m |
| step / kerb | 0.15 m |
| frontage | whole metres (`step: 1` for houses, `2` for shops and blocks); party walls (the ±X sides) blank unless `corner` |

## 4. A model file

```js
export const meta = {
  id: 'shopfront_walkup',      // = file name, = an id in wanted.json
  kit: 1,                      // kit version it was written for
  group: 'building',           // prop | building | large | landmark  (sets the triangle budget)
  title: 'Shopfront with flats above',
  status: 'wip',               // wip → review → approved
  author: 'antigravity',       // who claimed it
  serves: ['cafe', 'bank'],    // atlas filler kinds / core types it can be (atlas.json fillers + core_program); [] if none
  zones: ['downtown', 'commercial'],
  params: { w: { min: 8, max: 18, step: 2 }, d: { min: 12, max: 16, step: 2 }, floors: { min: 2, max: 4 },
            tenant: { any: 'serves' }, corner: { bool: true } },
  defaults: { w: 12, d: 14, floors: 3, tenant: 'cafe', corner: false, seed: 1 },
  anchors: ['entrance', 'back_door'],
  signs: ['name'],             // sign slots that MAY appear — most seeds have none
  samples: [ /* ≥ 3 parameter sets; the first is the hero picture */ ],
};
export function build(k, p) { /* k = the kit, p = the parameters */ }
```

A model with a fixed size (a landmark) gives `footprint: [w, d]` instead of `w` / `d` params.
The file imports nothing and uses no `Math.random`, `Date`, hex colour or three.js: the same seed must always give the
same building.

## 5. The kit API (`k`)

Positions are `[x, y, z]` with **x, z = centre and y = bottom**; sizes are `[w, h, d]`.

| Call | Draws |
|---|---|
| `k.box(at, size, slot, o)` | a block. `o.skip: ['+y', '-z'…]` drops faces nobody can see |
| `k.gable(at, size, slot, { ridge: 'x' \| 'z' })` | a pitched roof (triangular prism), `size[1]` = ridge height |
| `k.wedge(at, size, slot, { high })` | one slope: full height on the `high` side (`'-z'` default = high at the back, low at the street; `'+z' '-x' '+x'`), zero on the other. `size` stays in world axes. Shed roof, awning, ramp |
| `k.frustum(at, size, [tw, td], slot)` | tapered block (top `tw × td`, 0 allowed): hip roof, mansard, pyramid, spire |
| `k.cyl(at, r, h, slot, { rTop, seg })` | cylinder / cone: tank, column, silo, mast, round turret, tree crown |
| `k.limb(a, b, r, slot, { rEnd, seg, caps })` | a round bar between two points, any direction, smooth-shaded: wheel, pipe, branch, trunk, rail, lamp arm |
| `k.ball(c, r, slot, { squash, detail })` | a soft low-poly ball, smooth-shaded: leaf clumps, bushes, lamp globes, domes, boulders |
| `k.profile(at, [[x, y], …], width, slot, { rotY })` | a convex SIDE-VIEW outline pushed across Z: a car body, a ramp, a saw-tooth roof, a palm frond |
| `k.poly([[x, z], …], y, h, slot, o)` | a block on any CONVEX plan: chamfered corner, wedge-shaped lot, angled wing, octagonal tower |
| `k.onEdge(poly, i, { x, y, w, h }, slot, { proud })` · `k.edgeWindows(poly, i, { cols, rows, … })` | a slab / a grid of windows on wall `i` of a `k.poly` block (`x` from the middle of that wall) |
| `k.place(id, at, params, rotY)` | another model inside this one, with its own seed: `k.place('street_kit', [x, 0, z], { piece: 'car' }, 90)` |
| `k.ground(y)` | the model stands on its own slab (a lawn, a car park): things at this height get no underside |
| `k.steps(at, size, slot, { high, risers })` | a flight of steps, `size = [width, rise, run]`, climbing toward `high`; real steps near, one ramp at mid |
| `k.panel(box, face, { x, y, w, h }, slot, { proud, lod, skip })` | a thin slab on a wall face (`'+z' '-z' '+x' '-x'`) of an unrotated box. `x` = offset along the face from its centre (right = +, seen from outside), `y` = height above the box bottom, `proud` = how far it stands off the wall (default 0.04) |
| `k.shape(box, face, [[x, y], …], slot, { proud })` | a thin slab of any CONVEX outline (points counter-clockwise seen from outside): pediment, shield, odd window |
| `k.arch(box, face, { x, y, w, h }, slot, { proud })` | a round-headed window, door or arcade opening (`h` in all; the top `w / 2` is the half circle) |
| `k.disc(box, face, { x, y, r }, slot, { proud })` | a round window or medallion |
| `k.windows(box, face, { cols, rows, w, h, y0, dy, margin, mat, frame, skip, lod })` | a grid of windows: `y0` = sill above the box bottom, `dy` = floor pitch, `margin` = clear wall at each end (0.8), `frame` = slot or `null`, `skip: (col, row) => true` leaves a hole (for a door or a bay). Columns are spread evenly; one column is centred |
| `k.colX(box, face, { cols, margin }, c)` | the `x` of window column `c` — to line a door or a bay up with the windows |
| `k.door(box, face, { x, w, h, mat, frame, anchor })` | a door standing on the box bottom + an anchor 0.9 m in front of it at that height (`frame: null` = no frame, `anchor: 'back_door'`…) |
| `k.sign(box, face, { x, y, w, h })` | a sign board; the engine prints the tenant's name |
| `k.anchor(name, pos, facing)` | a named point (0° = facing +Z, 90° = +X) |
| `k.loft(path, section, slot, { frame, smooth, caps, lod })` | (kit 2.1, bridges) a 2-D `section` `[[u, v], …]` (or `(i, point) => section`) swept along a 3-D `path`: `frame: 'vertical'` keeps `v` up (decks, kerbs, fascias, barriers on a grade), `'normal'` turns with the path (arch ribs, chords). Returns the part with `part.path` |
| `k.cable(a, b, { sag, r, n, seg, slot })` | (kit 2.1) a hanging cable / wire: a parabola `sag` m deep between `a` and `b` made of `n` round bars |
| `k.railing(path, { h, post, style, slot, panel, bar, name, lod, collider })` | (kit 2.1) a guard rail on a walk edge: posts every `post` m, a top rail `h` m over the path (1.10 for people), infill `'bars'` · `'mesh'` · `'lattice'` · `'posts'` · `'parapet'`; colliders every 10 m; every 3rd post at mid distance, infill near only |
| `k.walk(name, [[x, y, z] × 4], extra)` | (kit 2.1) a walkable quad the engine's `surfaceAt` and the director use (road, sidewalks, stairs with `{ stair: steps }`); the same at every LOD (the gate checks) |
| `k.collider(center, size, rotY, kind)` | (kit 2.1) an extra collider (a rotated wall, a lamp pole) besides the automatic lod-2 boxes |
| `meta.fit(p) => p` | (kit 2.1, optional) normalises an impossible parameter set before building — `buildModel` and `model-check` call it (bridges: a pylon only for cable-stayed / suspension, a lift ≥ 110 m) |
| `k.chance(p, name)` `k.pick(list, name)` `k.int(a, b, name)` `k.rng()` | seeded choices; a `name` makes the choice show in `model-check <id> --seeds=1-40` |
| `k.lod` | 0, 1 or 2: the level being built |

Every part takes `lod` in its options: **2** = always drawn (the mass and the roof), **1** = near and mid (windows, doors,
awnings, chimneys, signs), **0** = near only (frames, mullions, pipes, roof clutter). Default: solids 2, panels 1.
`k.windows` / `k.door` / `k.steps` simplify themselves at mid distance. You may also branch yourself
(`if (k.lod === 0) … else if (k.lod === 1) …` for a cheaper stand-in) — but **every seeded choice and every door / anchor is
made outside such blocks, in the same order at every LOD**, or the far building stops matching the near one (the gate checks).
Solid lod-2 boxes at least 0.4 m high become the building's colliders automatically (`solid: false` to opt out); gables,
frustums and cylinders never do.
Good to know: every call returns its part (`part.at`, `part.size`) and `k.panel` / `k.windows` / `k.arch` need the very part
`k.box` returned; a panel is a 5-faced slab (10 triangles), so two panels laid over each other must differ on all four
edges as well as in `proud` (the sample makes frames 0.1 bigger all round) — `flat: true` keeps only its front (2), which is what
`flat: k.lod >= 1` in the sample does at mid distance; a panel may reach past the box it sits on; `k.gable`, `k.wedge`,
`k.frustum` are SOLID prisms (a roof that overhangs a wall hides the wall top behind its own end face); the lod-2 parts
must be the same at every LOD (only `seg` / `detail` may change), so a far stand-in is a lod-2 part drawn at all levels,
not a part that exists only far away; the 70 % height rule compares the far model with everything near, so keep tall
near-only things (masts, tanks) off low buildings; the sheet builds with a city, `--seeds` without one unless `--city=`.

Palette slots (`palette.json`; the three wall slots and `awning` / `accent` are sets — one pick per building, by seed):

| Slot | Use |
|---|---|
| `wall_a` · `wall_b` · `wall_c` | main wall · second wall (bays, bulkheads, wings) · base / ground floor (darker) |
| `trim` | frames, cornices, string courses, pilasters |
| `roof_flat` · `roof_pitch` | flat roof deck · pitched roof |
| `glass` · `glass_shop` · `glass_dark` | windows · shop fronts · tinted / closed |
| `door` · `wood` · `chimney` | doors · timber · chimney stacks |
| `metal` · `metal_dark` | plant, railings, pipes, sheet metal |
| `awning` · `accent` · `sign` | awnings · one accent colour · sign boards |
| `concrete` · `sidewalk` · `asphalt` · `grass` · `water` | ground |
| `leaf_a` `leaf_b` `leaf_c` `leaf_dark` `leaf_gold` `leaf_red` `blossom` (+ `_dk` of each) · `trunk` `trunk_dk` `bark_light` · `soil` | foliage (one leaf slot per plant, its `_dk` only underneath), bark, earth |
| `car_1` … `car_11` · `tire` · `chrome` · `lamp_glow` · `tail` · `line` | fixed colours for things that must differ inside one model: vehicles, lamps, road markings |

Missing a primitive? Do not work around it with tricks — ask the atlas owner session to add it to the kit (version bump).

## 6. Rules the gate enforces (`model-check`)

1. `meta` complete, id in `wanted.json`, ≥ 3 samples; the source imports nothing and is deterministic.
2. Builds without errors for every sample AND at the corners of every parameter range (smallest, largest, each tenant).
3. Only palette slots.
4. Triangle budgets (near / mid / far): prop 1 400 / 300 / 20 · building 2 500 / 700 / 90 · large 24 000 / 5 000 / 200 ·
   landmark 40 000 / 6 000 / 400 · bridge 45 000 / 8 000 / 800 (one model spans up to 280 m). Each LOD lighter than the one before.
5. Inside the footprint (0.2 m tolerance below 2.4 m, 1.5 m above), nothing under the ground.
6. **No coplanar faces** (owner rule, z-fighting): two faces looking the same way less than 8 mm apart that overlap. Use
   `k.panel` (it stands proud of the wall), make parts longer than their neighbours, or butt them.
7. No part thinner than 2 cm.
8. The far model keeps the height of the near one (≥ 70 %; placed props do not count) and a `building` has at least one
   collider.
9. Anchors promised in `meta` exist and are the same at every LOD; every sign slot used is listed in `meta.signs`; a door
   is at least 0.9 × 2.1 m.
10. **Variety** — 40 seeds of the first sample are built and compared (no city, so every style is equal):

    | group | named choices that change | values of `style` | different buildings at mid distance | different far silhouettes | roofline spread | biggest share of one identical building | seeds with a name board |
    |---|---|---|---|---|---|---|---|
    | building | ≥ 7 | ≥ 5 | ≥ 32 of 40 | ≥ 10 | ≥ 2 m | ≤ 6 % | ≤ 30 % |
    | large | ≥ 4 | — | ≥ 12 | ≥ 3 | — | ≤ 20 % | ≤ 60 % |
    | landmark | ≥ 2 | — | ≥ 4 | ≥ 2 | — | ≤ 50 % | any |
    | bridge | ≥ 3 | — | ≥ 4 | ≥ 2 | ≥ 0.5 m | — | any |

    A "named choice" is `k.pick(list, 'roof')` / `k.chance(0.5, 'door left')` / `k.int(0, 2, 'composition')`. The sample
    has 12: style (8) · roof (3–4 per style) · composition (3 per style) · shop height · floor height · massing (block,
    lower wing left / right, jettied upper floors) · top floor (same, two-tone, set-back penthouse) · ground-floor colour ·
    door place · shade · sign kind · roof clutter. The numbers are a floor, not the goal — the goal is the variety rows of
    the sheet.

## 7. Rules only a person can judge (the preview sheet and the street sheet)

- **Break the box** (owner, third round). A street of rectangular prisms reads as copies whatever the trim. Every
  generic building must be able to be more than one box: a lower wing, upper floors set back behind a terrace or pushed
  out over the pavement, a stair tower through the roof, a round corner turret with a cone, a chamfered or rounded
  corner (`k.poly`, `k.cyl`), a porch, a yard, a recessed entrance. Open sites (park, car park, filling station) are part
  of the street too: they are the gaps that let it breathe.
- **Move the height.** Use the whole range the type allows (the sample goes from one storey to six) and vary floor
  heights, so the roofline of a street steps up and down.
- **Round things are round** (owner, fourth round: "cars and street trees are too boxy, not pretty"). Anything the eye
  knows as round or soft — wheels, tree crowns, bushes, lamp globes, barrels, pipes, a car's nose and windscreen — is
  built from `k.limb`, `k.ball` and `k.profile`, never from boxes. Spend the triangles near (`k.lod === 0`: more sides,
  `detail: 1`, hubs, lamps, mirrors, pillars) and fall back to a few smooth pieces at mid distance. The sample is
  `street_kit`: nine vehicle kinds on a side-view body with a glass cabin, eight tree species by city with clumped crowns.
  **One leaf colour per tree** — the only second tone is the darker shade of the same leaf (`leaf_a` + `leaf_a_dk`) under
  the crown; never two kinds of leaf on one tree.
  A model that needs a car or a tree places it (`k.place('street_kit', …, { piece: 'car' })`) — never its own box version.
- **Give it life.** Fire escapes, flower boxes, window air units, roof plant, aerials, blank hoardings, balconies with
  railings, terrace rails, hanging signs — on the building; trees, lamps, benches, bins, bus stops, parked cars, café
  tables, crates — from `street_kit` (pieces: tree, car, lamp, bench, bin, hydrant, bus_stop, cafe_set, planter, mailbox,
  bollards, crates, bike_rack, newsstand), placed by the generator or with `k.place`.

- **Big readable shapes first.** The channel look is bold black figures over calm backgrounds: a building is a few clear
  masses, one rhythm of windows, one accent (awning, sign, door). No greebles, no noise. If a detail does not read in the
  "street of samples" picture, delete it.
- **Never text or logos in the model.** Names go through `k.sign` (English, printed by the engine; the episode code never
  appears on screen).
- **Variety comes from the seed, at three levels at once**: (1) the *style* — a different composition, not different trim:
  arched windows over an arcade, a ribbon-window modern box, a brick warehouse with piers and glazing bars, a half-timbered
  gable; (2) the *mass* — floor heights, a lower wing, a jettied floor, a penthouse, the roof shape, so that rooflines step
  up and down along the street; (3) the *dress* — window shape and count, bays, pilasters, bands, shutters, balconies, the
  ground-floor colour and layout, the shade, the roof clutter, and the colour sets (walls, trim, roofs and doors each pick
  on their own). Give every city its own style mix (`CITY_MIX` in the sample). Judge the **variety row** of the sheet (16 seeds, nothing else
  changed): if two neighbours look like copies, or all sixteen share one obvious recipe (the same base stripe, the same
  cornice, the same sign), add or widen an axis. They must still look like one street of one city.
- **A written name is the exception.** About one shop in five carries a name board (`k.sign`), never more than three in ten; the others are
  recognised by form — an awning, a painted shop front, a blank fascia band, a small hanging sign without letters, or
  nothing at all. Never the same sign layout on every building.
- **Every side is finished**: the back has a door and windows; party walls are blank; a `corner` building has windows on +X.
- **Each tenant must be recognisable without a sign** where it matters (a bank is closed and heavy, a café is glass and
  awning, a fire station is big doors and a tower).
- The six city themes must all look right — check the bottom row of the sheet.
- No gore, no children in danger, nothing that breaks the channel's content limits.

## 8. How to build one (every agent, every model)

1. `node pipeline/atlas/model-check.mjs --board` → pick a `free` id (lowest `pri` first) from `wanted.json`.
2. Claim it: create `models/<id>.mjs` (same structure as `shopfront_walkup.mjs`) with your `id`, `author` and
   `status: 'wip'` from its first save. The file IS the claim — never take an id whose file exists.
3. Write `meta` (parameters, samples) and `build`. Mass first (lod 2), then mid detail, then near detail.
4. `model-check <id>` until it prints `OK` — at most a few rounds; it is mechanical.
5. `model-preview <id>` and LOOK at the sheet (then `--street` to see it among the others): scale figure against the door, the street of samples, the three LODs, the six
   cities. Fix what looks wrong; render again. The sheet shows sample 1 as the hero, in the variety row (seeds 1–16) and in the
   LOD row, all samples as a street (fronts on one line), two generated streets (every parameter random, two cities), and
   sample 2 in the six cities — order the samples for that. `model-check <id>
   --seeds=1-40` lists what each seed picks, to choose sample seeds that show the range.
6. Set `status: 'review'` and report: the model id, the sheet path, what the parameters do, any weak spot.
7. The owner (or the atlas owner session on his word) sets `approved`.

One agent = one model file at a time. Touch nothing else: not the kit, the palette, `wanted.json`, another agent's model, the
atlas, the H3 engine. No commit unless the owner asks. Brief to hand to an agent: `pipeline/atlas/MODEL_BRIEF.md`.

## 9. Not in the kit yet (roadmap)

- **Block generator**: lot polygon → sidewalk, parcels along the streets, the named tenant, yard / parking.
- **Engine loader** in H3: merged geometry per material, instancing, LOD by camera distance, far plane and fog for city
  scale, sign printing, colliders and anchors into the director.
- **Ground**: roads, junctions, bridges, water, terrain from the atlas lines (the `street_kit` and `bridge_kit` models are
  the pieces; laying them out is generator work).
- **Interiors** are separate sets (like the custody set of the H3 test), built only when an episode goes inside; the
  `entrance` anchor is where the two meet.
- Curved or organic hero shapes the primitives cannot do (a dome): added to the kit as new primitives when the first model
  needs them (bridges added `loft`, `cable`, `railing`, `walk`, `collider` in kit 2.1 — `docs/bridges.md`; bridges also pass
  `node pipeline/atlas/bridge-check.mjs`). A model's `walks` and `colliders` are what the engine uses on bridges:
  `walks` (identical at every LOD) become `surfaceAt`, `colliders` replace the bbox collider; a model placed with its
  own base height carries `y0` on the placement (`docs/bridges.md` §12).
