# World loader (W7) — the city and the items in the H3 engine (pass 1, 2026-12-09)

Phase W7 of `docs/world-roadmap.md`, opened first by the owner (2026-12-09). The first H3 episode is set in **Bellhaven**, so
everything is tested on Bellhaven downtown first. This page fixes the **layout format** the loader reads: the block generator
(W5) and the ground pass (W6) write it later; until then a stand-in writer fills it from the street plan.

```
node pipeline/atlas/city-layout.mjs BEL --name downtown        # stand-in layout round Bellhaven Tower (1.6 × 1.1 km)
node pipeline/atlas/city-layout.mjs BEL --at BEL-central --size 1.2,0.8 --name station
node pipeline/atlas/city-layout.mjs BEL --box 119.8,90.9,121.6,92.1 --name x
node pipeline/atlas/city-view.mjs BEL_downtown [--dump]        # test sheet → channel/atlas/build/city/BEL_downtown.png
node pipeline/atlas/city-view.mjs BEL_downtown --serve         # orbit it in a browser (127.0.0.1:4322)
```

## 1. Files

| File | What |
|---|---|
| `pipeline/atlas/city-layout.mjs` | STAND-IN layout writer (frozen street JSON → layout); replaced by W5 + W6 |
| `channel/atlas/build/layout/<CITY>_<name>.json` | a layout (generated, not committed) |
| `channel/h3/engine/city.js` | the city loader: `loadCityKit`, `createCity`, `applyCityAtmosphere` |
| `channel/h3/engine/items.js` | the item loader: `loadItemKit`, `makeItem`, `holdItem`, `itemLight` |
| `channel/h3/viewer/city.html` + `city-view.js` | the test page (sheet / orbit) |
| `pipeline/atlas/city-view.mjs` | serves the page, screenshots the sheet |

The engine imports the kit straight from `channel/atlas/kit/` (`kit.mjs`, `item-three.js`): one source for the preview
sheets, Kho 3D and the episodes.

## 2. Layout format `sbp-city-layout` v1

```jsonc
{
  "format": "sbp-city-layout", "version": 1, "source": "…", "city": "BEL", "atlas_version": 2, "seed": 1,
  "frame": { "origin_km": [x, y], "box_km": [x0, y0, x1, y1], "units": "m" },   // x = atlas east, z = atlas y, y up
  "size_m": [W, D],
  "roads": [ { "id", "cls", "name", "w": 13, "walk": 3, "line": [[x, z], …] } ],    // w = right of way, walk = each pavement
  "lots":  [ { "id", "zone", "kind", "what", "name", "ground": "paved|yard|park|plaza", "poly": [[x, z], …] } ],
  "place": [ { "m": "<model id>", "p": { params, "seed" }, "at": [x, z], "rot": deg, "lot", "name"?, "prop"? } ],
  "mass":  [ { "kind": "@tower|@block|@garage|@house|@shed|@landmark", "poly": [[x, z]…], "h": m, "roof": "flat|gable",
               "slot": "<palette slot>", "lot", "name"? } ]
}
```

- A `place` model stands with its origin at `at`, turned `rot`° about +Y; 0° = its street front faces +Z (City Kit frame).
- `prop: true` = a street piece (no collider). `name` = the text of its name board (only on models that print one).
- `mass` = a stand-in for a building with no model yet: the W3 / W8 models replace them as they are approved. A landmark
  without a model is one `@landmark` massing of its lot (height from "N floors" in its name, towers 160–240 m).
- Units: metres; the origin is the area's centre (`origin_km` in atlas km). Same seed + same inputs = same layout.

**W5 / W6 contract:** write this format (more `place` and fewer `mass` as models exist; roads may gain `junctions` /
`bridges` / `kerb` fields — a new field is optional for the loader, never a change of meaning). Bump `version` only for a
breaking change, and keep the loader reading v1.

## 3. City loader (`city.js`)

- `createCity({ layout, kit, toonGrad, tile = 150, lodDist = [230, 650], signs, noInk })` → `{ group, update(camera),
  prepare(camera?), blocked(x, z, pad), pavementSpot({ road, near, side, inset }), colliders, anchors, stats }`.
- **Ground**: one mesh per colour: lot fills, pavements, carriageways, dashed centre lines on arterials (layers 20 mm apart:
  base −0.08, lots −0.04, pavement 0, road +0.02, lines +0.035 — no z-fighting).
- **Tiles**: placements and massing are cut into `tile` m squares; each tile builds kit LOD 0 / 1 / 2 the first time a camera
  needs it, all models of one colour merged into one mesh. `update(camera)` shows the level by distance (near < 230 m, mid
  < 650 m, far beyond; height counts a little) and hides tiles outside the view. `prepare()` builds every far level first —
  that also fills `colliders` and `anchors` (identical at every LOD).
- **Colliders**: one oriented box per building / massing `{ id, model, center: [x, z], half: [hx, hz], rot, h }`;
  `blocked(x, z)` tests a point. (The H3 director's `createWorldColliders` takes axis-aligned boxes; feeding these in is
  the next step — see §5.)
- **Anchors**: every model anchor (`entrance`, `back_door`, `loading`, `parking`, `pump`…) in world metres with `facing`
  (deg) and the door size: where an episode enters a building (interiors meet the city there).
- **Atmosphere**: `applyCityAtmosphere(scene, camera, { sky, near, far })` — fog colour = sky, far plane 1.1 × fog end.
- Signs: name boards are canvas text planes on the near level only (`noInk` keeps them out of the outline pass).

## 4. Item loader (`items.js`)

- `makeItem(kit, id, { params: { variant, state, on, seed }, pose: { joint: value }, lod, toonGrad })` → `{ group,
  setJoint(name, v), anchor(name), anchors, meta, params }` (joints are live: hinge / spin in degrees, slide in metres).
- `holdItem(fig, item, { hand: 'R' | 'L', grip, roll, shape })` parents the item to `fig.handR` / `fig.handL` so the grip
  sits in the fist: the grip's `axis` (little finger → thumb) goes to the hand's +Z, its `palm` to +X (right) / −X (left);
  the figure's scale is undone so the item keeps its real size. Default grip: `grip_r` in the right hand, `grip_l` (else
  `grip_r`) in the left. The hand shape is set to `grip` when the rig has it.
- `itemLight(item, { point })` adds a spot light at the item's `light` / `beam` / `lamp` point, along its `dir`.

## 5. In an H3 episode (director hook, pass 2)

```jsonc
// world.json — the city is the set (prefabs optional; validate checks the layout exists)
"city": { "layout": "BEL_downtown",          // channel/atlas/build/layout/<name>.json (the build stages it under assets/city/)
          "origin": [-19.2, -34.5],          // the layout point that sits at the scene origin (keeps scene numbers small)
          "clear": [[x, z, r]],              // scene metres: street pieces inside left out (room to stage)
          "fog": { "near": 330, "far": 1450 }, "sky": "#cfe2ec", "lodDist": [230, 650], "signs": true }
// cast.json — items in the hands
"you": { …, "items": [ { "id": "flashlight", "hand": "R", "params": { "variant": "handheld", "on": true }, "aim": true },
                       { "id": "bag", "hand": "L", "params": { "variant": "carrier", "state": "full" } } ] }
```

- `mountH3Scene` fetches the layout, `createDirector` mounts it (`import("./city.js")` only when a world has a city, so
  other episodes load nothing new), registers every building as an oriented collider (`colliders.setObb`, enforced like a
  solid box), applies the city fog / far plane unless `world.fog` is set, and calls `city.update(camera)` every frame.
- Items: `import("./items.js")` only when a cast has `items`; `hang` (bags, buckets: upright from the fist) and `aim`
  (torches: point where the body faces, `aimPitch` ° down) are re-solved every frame after the pose; `light` / `params.on`
  adds the lamp; `light: { cone: true }` also draws a faint beam cone (night scenes — in daylight its shape shows).
- Camera (pass 3): a kit shot (`frame`) never stands inside a building or films its subject through one — the director
  moves it to the nearest clear set-up (clear of buildings AND of other people standing in front of the subject) (`camera-kit.js` `cityBlocker` / `avoidCity`: `from` ± 15° … 180°, a two-shot
  `swing`s off the square or takes the other side, an over-the-shoulder takes the other shoulder or comes closer, then a
  higher camera, 6 / 12 m). The camera gate does the same: `[CAM_CITY]` warning = moved (it names the new set-up, copy it
  into the scene to make it explicit), error = nothing clear found. `"city": "keep"` on a shot turns it off.
  Hand-placed shots (`pos0` / `pos1`) are not moved.
- `pipeline/h3/build.mjs` stages the layout (`assets/city/`) and the kit (`video/atlas/kit/` + `models/index.json`, so the
  loaders ask only for models that exist).
- Test episode: `episodes/_h3_city_test` (a Bellhaven pavement: "you" walks with a torch, a neighbour holds a bag) —
  `node pipeline/h3/build.mjs episodes/_h3_city_test` → `node pipeline/h3/snapshot.mjs episodes/_h3_city_test`.

## 5b. Ground (W6)

The ground is draped on the atlas terrain (water, road decks, horizon, a levelled stage round the scene origin):
`docs/world-ground.md`. World keys `city.stage` and `city.horizon` are explained there.

## 6. Not done yet (next W7 passes)

- ~~Two-hand grips (`grip_l` on a long gun's fore-end) need hand IK onto the second grip; joints on the timeline (`trigger`, `fore_end`, vehicle doors) from scene keys; items picked up / put down / handed over mid-scene.~~ **Done (2026-12-11, Wave 7):** `items.js` `solveTwoHandItemIK`, `item-keys.js` (`scene.itemKeys[]` incl. `by: { actor, clip }`), and `motion-handoff.js` (`actor.motion.items[]` `take` / `put` / `stow` / `give` / `draw` / `grip2`, bag `fill` rise, surface resting).
- Instancing of repeated street pieces; shadows sized to the camera at city scale; a frame-time budget for building tiles
  during a render.
- Ground detail is W6: kerbs, junction corners, crossings, bridges, water, rail; and the stand-in writer is W5's to replace.
