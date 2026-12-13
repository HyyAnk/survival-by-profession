# World ground (W6) — terrain, water, decks, horizon

Pass 1, 2026-12-09 (owner: "Làm W6 ở đây, dùng các thư viện đó"). Phase W6 of `docs/world-roadmap.md`. The city loader
(`docs/world-loader.md`, W7) uses it.

**2026-12-13** · [W18.1–W18.6 landscape](world-w18-landscape.md) updates the distant mesh to 150 m, resamples baked trees and rocks on the rendered triangles, clips shores and adds regional vegetation, cloud shadows and valley mist. The original passes below describe the earlier 300 m render grid. The baked horizon map still uses 300 m samples.

## What exists

| Piece | File | What it does |
|---|---|---|
| Terrain | `channel/atlas/ground/terrain.mjs` | `createTerrain(atlas.terrain)` → `heightAt / waterAt / classAt` for any point of the region, metres above sea level, from the atlas layers alone (no height-map file). Pure, node + browser. |
| Region map | `pipeline/atlas/terrain-build.mjs` | shaded relief map `channel/atlas/build/terrain/region.png` + `region.json` (peak / city heights, river and lake levels). `--box x0,y0,x1,y1 --px 0.02 --name part` for a close-up. |
| Layout | `pipeline/atlas/city-layout.mjs` | every layout now carries `terrain: { version, seed, region_km, layers, urban }` (the atlas terrain layers + city district polygons, a few kB); street pieces are never placed in water |
| City ground | `channel/h3/engine/city-ground.js` | the layout's ground layers draped on the terrain, sea / river / lake surfaces, road decks over water, the land to the horizon |
| Libraries | `channel/atlas/vendor/` | simplex-noise 4.0.3 (MIT), earcut 3.2.4 (ISC), polygon-clipping 0.15.7 (MIT) — see its README |

three-mesh-bvh was looked at and left out of pass 1: nothing needs ray casts against meshes yet (heights are analytic,
the stage is levelled). It comes in with figures that walk on slopes.

## The terrain (method after Red Blob Games' mapgen4 — ideas only)

- **Land** rises with the distance from the coast (≈ 1 m at the shore, ~20 m after 10 km, +0.8 m/km beyond), plus
  foothills that climb toward the mountain range (up to +160 m within 22 km of it), plus gentle noise.
- **Mountains**: inside `terrain.mountains` the land climbs 220 m at the edge and up to ~1.6 km inside, sharp ridged
  crests; each `peaks[]` entry is a bell that reaches its atlas height exactly (Mount Corrin 2810 m).
- **Hills**: a dome of ~150 m with rough detail. **Marsh**: held at ~1 m. **Farmland**: flatter.
- **Sea**: a short step off the shore, then a slow fall to ~35 m deep. Sea level = 0.
- **Rivers** are smoothed exactly as the street planner smooths them (chaikin × 2 — so the water meets the lots and
  embankment roads it planned) and carve a channel exactly their width; the water level only falls downstream and a
  tributary meets its main river at the main river's level (`region.json` lists them). Banks rise 1.2 m above the water
  and ease into the land over a valley of `max(0.35 km, 2.5 × width)`.
- **Lakes**: a flat sheet 1.5 m under the lowest shore point, a basin under it, dry banks round it.
- **Detail**: simplex noise on a 50 m lattice (cached, bilinear) + a fine layer — strong on slopes, ±0.35 m on the flat.
  Cost: a 2 × 2 km city at 8 m spacing ≈ 25 ms in node.
- `classAt` colours the far land: sea / river / lake / beach / urban (inside a city district) / marsh / farm / forest /
  hills / rock (> ~950 m) / snow (> ~1900 m) / land.

Deterministic for `atlas.terrain_seed` (default 7). Changing the formulas changes every city's ground: bump
`TERRAIN_VERSION` and say so (it is part of the frozen world from the next atlas version).

## The city ground (`city-ground.js`, used by `createCity`)

- **Layers**, draped: base lattice (8 m) −0.16 m · lot fill −0.07 · quay apron −0.03 · carriageway 0 · markings +0.045
  · pavement +0.13 · kerb top +0.16 (≥ 3 cm apart: on a slope two layers' surfaces differ by a few cm between their
  vertices). Triangles are split until no edge is longer than 10 m. Streets: "Streets (W6 pass 3)" below.
- The base lattice inside the layout is paving; in its 260 m margin it is what the land is (more city in a district,
  sand, grass), so it meets the horizon ring.
- **Buildings** stand at the lowest corner of their footprint (never float); massing walls run 1.2 m into the ground.
  Street pieces and figures use `surfaceAt` (the deck where there is one, else the land).
- **Water**: NO water surface lies under land anywhere (seen from far off, the depth buffer cannot part land 1–2 m above
  a sea plane: it flooded the city in high views). The sea = an 8 m grid over the sea cells of the city box (real depth
  per vertex), each horizon ring's own sea triangles (a triangle is water when two of its corners are sea, so the coast
  follows diagonals), and outside the rings a frame reaching 50 km+ (past any camera's far plane, so it clips into the
  sky). Each river is a ribbon at its falling level in seven lanes across (12 m past each bank, the bank, 6 m in, the
  middle), each point pushed out along a mitred normal (one normal per segment opened wedge holes on the outer side of
  bends), at the level `T.waterAt` gives there (the terrain's and the quays' level); lakes are their outline pushed out
  40 m at the lake level. River banks are mitred and split every 20 m (`T.shoreLines`) so a quay stands exactly on the
  water's edge. Water takes no shadows (the shadow map ends a few hundred metres out: a far deck's shadow floated as a
  cut-off sliver). At a city quay the base lattice leaves out every triangle from the bed up to the quay top (the wall
  covers the water side, a 16 m apron starting 0.8 m in covers the land side), and lots drop triangles that slope down
  into the water. Deep-water thresholds match the terrain (sea 3 m, river 2.5 m), so only real shallows read lighter.
- **Water look** (pass 2, owner 2026-12-09 "the water is too flat", `channel/h3/engine/water.js`): a toon material with
  depth tint (shallows lighter / greener, deep darker: `aDepth`), a broken foam line where water meets a natural shore
  or bank (`aFoam`; quays get a foam strip at the wall foot and along pier sides instead), short light wave dashes
  (across the wind; along the flow on rivers: `aFlow`), and a lighter sheen at a grazing view (far water, the
  horizon). `uTime` moves dashes and foam; the director sets it from the timeline every frame (`city.setTime`), so it
  stays seekable.
- **Suspension spans**: side spans are 0.38 of the main span (max 1300 m); past the anchorages a long crossing is an
  approach viaduct on piers.
- **Debug**: `HIDE=<regex> node pipeline/atlas/city-view.mjs <layout>` hides meshes by name (`?hide=` in the viewer) —
  to find which layer draws a stray shape.
- **Ink**: sea pieces are ink MASKS (`mesh.userData.inkMask` in the `noInk` list, `renderer.js`): in the ink pre-pass
  they write their depth but a flat code instead of normals: water `inkMask = true` (MASK_SEA), the horizon rings
  `inkMask = "land"` (MASK_LAND). Where no solid sample is near, the composer draws only far land against the sky or
  itself (mountain silhouettes, ridges): no band along the sea horizon, no stepped far coast, nothing under the water.
  A building or bridge against the sea, the land or the sky keeps every outline. Structures stop 0.6 m under the water. The horizon rings take no ink.
- **Bridge models (2026-12-10, `docs/bridges.md` §12)**: when the City Kit has `bridge_kit`, `city-bridge-kit.js` carries
  the named atlas bridges (pieces along the atlas line, graded ends + ramps to the land in reach) and every straight-
  enough city crossing ≤ 400 m (one girder / arch / truss + ramps); `surfaceAt` reads their walks (`surfaceUnder` the
  land below), each piece is its own tile, their colliders block figures and kit cameras, and the streets draw only road
  + markings on them. What the kit does not take (dead ends in the water, crossings > 400 m or bent > 30 m, the Bay
  Expressway side branch onto the Narrows) keeps the deck + `city-bridges.js` below.
- **Decks**: a road whose centre line runs over water is carried on a 1.3 m slab with 1.05 m parapets, eased back to
  the land at ≤ 6 % (at least 45 m) each side. Its height: a named atlas bridge it runs along (≤ 300 m off, near
  parallel) gives its kind and profile (clearance reached at 4.5 % from each shore); any other crossing stands at
  water + its kind's clearance.
- **Bridges** (pass 2, `channel/h3/engine/city-bridges.js`, pure geometry): `girder` (< 45 m, or > 420 m runs: girder
  + two-column bents every 28 m + abutments), `viaduct` (freeways > 140 m, Greywater Viaduct: box girder, single tall
  piers every 48 m), `arch` (tied steel arch over the deck, 45–420 m), `truss` (through truss, ≤ 200 m, one crossing in
  three by a hash), `cable` (cable-stayed: two towers, stay fans), `suspension` (two towers, main cables, hangers,
  anchorages), `lift` (two towers with counterweights, truss lift span), `causeway` (low road on a stone embankment).
  Named kinds come from the atlas name (`kindOfName`): Bay Bridge = cable, East Channel = lift, Narrows Bridge =
  suspension, Narrows Causeway = causeway, Greywater Viaduct = viaduct, dam crest = no structure. Clearances: girder 6,
  arch / truss 7, lift 12, viaduct 22, cable 45, suspension 60, causeway 2.5 m. The named bridges outside the layout
  are drawn whole out to the horizon (coarser beyond 2.5 km), so a harbour shot shows the Bay Bridge 7 km long.
  Every bridge leaves a spot in `city.bridges` (`{ name, kind, at, y, t, len }`) for viewers and cameras.
- **Quays (kè)** (pass 2): where city land (a street plan's domain, `terrain.urban`) is within 200 m of the water, the
  terrain has a vertical edge 1.8 m (`T.QUAY`) over the water and 4 m deep at once (rivers: ≥ 2.5 m); natural shores
  keep a slope / beach. The ground draws a concrete wall block reaching 2.5 m out over the water from 5 m under the
  water to the top (it hides the lattice's slant), a light kerb on its edge, dark bollards every 18 m and a paved
  apron 10 m deep behind it. The wall follows the atlas coast / river bank exactly (`T.shoreLines(box)`).
- **Piers (bến)** (pass 2): the street plan's pier spec (`channel/atlas/streets/<CITY>.json → piers`) laid out by
  `city-layout.mjs` like the plan maps (square to the planner's coast, every `every` km by the harbour district; reach
  0.6 km here, 0.4 on the maps), written to `layout.piers` `[{ id, district, root, dir, poly }]`. Drawn as a slab
  at quay height (+6 cm) with a fascia, piles every 10 m along both long edges, kerbs and bollards; `surfaceAt`
  stands on them.
- **Horizon**: two rings of land round the city (to 3 km at 30 m, to 24 km at 300 m), vertex-coloured by class, a
  little lower than the city ground so they never show through it. `horizon: null` turns them off (gates, node).
- **Stage**: `stage: { at, r0 = 60, r1 = 160 }` levels the land inside `r0` to the height at `at`, eased out to `r1`
  (water is never levelled). The H3 director passes the scene origin, so the motion engine keeps its flat floor at
  y = 0 while the city round the scene rises and falls.

API additions on the city object: `heightAt(x, z)`, `surfaceAt(x, z)`, `waterAt(x, z)`, `stageY`, `groundStats`
(`tris, decks, water, bridges, quays, piers`), `bridges` (spots), `terrain`; colliders carry `y0` (their base height);
`pavementSpot()` returns `y`. Buildings stand on their lowest LAND corner — a corner over the water never pulls a base
down, and a massing wholly over the water is not drawn (a street-plan lot past the shore: the planner smooths the
coast, the terrain keeps the atlas polygon).

Layout additions (`city-layout.mjs`): `piers`, `terrain.urban` (= every city's street-plan domain, `urbanPolys` in
`pipeline/atlas/lib.mjs`), `terrain.bridges` (the atlas `bridge` / `causeway` features).

## In an H3 episode

```jsonc
"city": { "layout": "ALD_river", "origin": [0, 0],
          "stage": { "r0": 60, "r1": 160 },          // the levelled action area round the origin (metres)
          "horizon": { "near": 3000, "far": 14000 }, // or null
          "fog": { "near": 700, "far": 4200 },       // with terrain, a longer fog shows hills and the sea
          "look": "flat" }                           // optional: the painted look is the default (owner 2026-12-10)
```

- **Look**: every city scene draws the painted look ("Painted look" below) unless `city.look: "flat"`. The director calls
  `city.paint.update(camera, t, renderer, { everyFrame: true })` in `renderAt`: wind on the timeline time, the tufts' mask
  redrawn every frame (≈ 1–2 ms), so any frame renders on its own (seekable, any worker). Test scene `episodes/_h3_paint_test`
  (a copy of `_h3_city_test`; `compare/flat_vs_painted.jpg`).

- The director lifts the city so the stage is at y = 0, puts every collider at its base height, and gives the camera
  kit the land too: a camera is never under the ground and a hill between it and the subject counts as blocking.
- **Feet on the ground (2026-12-10)**: with a city every actor's feet follow `city.surfaceAt` by default (`ground: "follow"`:
  the 0.13 m pavement, kerbs and dropped kerbs, slopes, a bridge's walks); `ground: "under"` = the land under a bridge,
  `ground: false` (actor / scene / world.city) = the old flat floor y = 0. Was off by default: feet sank 0.13 m into every
  pavement. Stairs only where surfaceAt knows them (bridge walks; any multi-level stair = gap #12).
- **Scene vehicles on the ground (2026-12-10)**: `scene.vehicles` in a city stand on the plane through the ground under their
  four wheels (`motion-vehicle.js vehicleGroundSeat`, lifted by the plane's twist): they climb a kerb onto the pavement, lean
  on a cross-slope, pitch on a ramp / bridge deck; a two-wheeler only pitches. Everything that reads `vehicleFrame` follows
  (riders, boarding, fx); a blast / flip starts from the ground where it stands. The director gives each spec a hidden
  `_ground` before tracks compile; `ground: false` on the vehicle / scene / world.city = y = 0. Test `episodes/_h3_kerb_test`
  (a sedan mounts the pavement at 6.5 s); math check: no wheel sinks more than the body roll already did on flat ground (2.5 cm).
- **Parked cars** (street_kit `car`, city.js `carSeat`) sit on the plane through the ground under their four wheels, lifted
  by its twist: half on a kerb the car leans (≤ ~5°) instead of sinking 0.14 m (BEL_downtown: 59 of 2721 sank, 44 floated).
- Camera gate: `[CITY_STAGE]` (warning) when an actor goes farther from the origin than `stage.r0`.
- Build: `channel/atlas/ground/` and `channel/atlas/vendor/` are staged next to the kit (`video/atlas/`).

## Checks

- `node pipeline/atlas/terrain-build.mjs` → look at `region.png` (one image; send batches to `h2-look`).
- `node pipeline/atlas/city-view.mjs <layout> --dump` → the test sheet has a "ground" row (the water's edge from the
  land, along the shore, high toward the land beyond). Test layouts: `BEL_downtown` (flat, inland), `BEL_oldharbor`
  (sea front, 7 piers, the Bay Bridge / East Channel / causeway far off), `ALD_river` (foothills, the Greywater River with
quays and a tied-arch bridge, the reservoir and the mountains to the north), `KES_narrows`
(`--box 123.0,78.6,124.6,79.7`: sea quays, piers, a freeway viaduct, a truss, the Narrows suspension bridge). The sheet
has a "Bridges" row: each of the nearest four from the side.

## Streets (W6 pass 3, 2026-12-09 — `channel/h3/engine/city-streets.js`)

Owner 2026-12-09: "đường phố vẫn chưa được tốt … thiếu vạch kẻ đường, texture nhẹ cho vỉa hè". The road ribbons of pass 1
are replaced by `buildStreets()` (called from `city-ground.js`):

- **Carriageway** = the centre lines buffered to their carriageway half-width (`w/2 − walk`) and CLOSED by
  `R_CORNER` = 5.5 m (dilate, then erode): every junction mouth gets a round kerb, straight runs are unchanged.
  Worked out per 80 m tile (polygon-clipping, snapped to 1 cm) — small polygons, ~1–2 s for a 1.6 × 1.1 km layout.
- **Pavement** = every road's right of way minus the carriageway, **KERB = 0.13 m** over the carriageway. Its road edge
  has a vertical kerb face + a 0.25 m light kerb-stone top (+0.03); its back edge a skirt down to the lot level.
- **Heights** (over the land): carriageway 0 · markings +0.045 · pavement +0.13 · kerb top +0.16; lots −0.07, base −0.16.
  `surfaceAt` adds KERB on a pavement (street pieces, `pavementSpot`); the city's `stageY` is the surface at the stage
  point, so a scene whose origin is on a pavement has its floor (y = 0) on the pavement, one on the road on the road.
  (The motion engine still has one flat floor: a figure that walks off the kerb stays at the stage floor.)
- **Markings** (white, never through a junction): freeway double centre + lanes at 3.6 / 7.2 / 10.8 m + edge lines;
  arterial double centre + lane dashes at ±3.3 m + edge lines; drive dashed centre + edge lines; local dashed centre;
  lane none. On every junction arm (not lane / freeway): a zebra crossing just outside the junction box and a stop line
  over the inbound half (right-hand traffic). Bay ticks round each parked `street_kit` car.
- **Texture**: pavements = 0.9 × 0.6 m slabs (3.6 m tile) laid along the nearest road; asphalt = aggregate, patches,
  hairline cracks (12 m tile); a low-frequency vertex tint (±4.5 %) breaks the repeat. Without a canvas (node, gates)
  the same geometry is drawn in plain colours.
- Junctions are found on the centre lines (crossings + T ends within the carriageway), merged within 14 m. A junction's
  box along each road = the widest other carriageway half + R + 0.2 m: crossings start where the kerb runs straight.
- **Dropped kerbs** (pass 3b): where a crossing meets the kerb the pavement slopes down to +0.02 over 1.5 m, 3 m wide
  with 0.55 m flanks; the kerb face and top follow it (the pavement mesh gets extra points on the ramp's knots only).
- **Street detail**: gullies (grate in a lighter frame) against both kerbs every ~26–34 m, manholes in a wheel path
  every ~45–80 m, small square covers on pavements — all flat pieces 15–25 mm over their surface, outside junctions.
- **Signals and signs**: a junction with an arterial / drive / freeway (or 5+ arms) gets traffic lights on every arm
  (3.4 m post; on carriageways ≥ 11 m a 5.6 m post with a mast arm and a second head over the inbound lane; one lamp lit,
  the first road green, the rest red; a push button); a local junction with 4+ arms gets a STOP sign on every arm, a
  local T a give-way triangle on its stem. Each stands on the inbound pavement 0.55 m from the kerb, just behind the
  stop line, facing the traffic that must stop. Code geometry in city-streets.js (no colliders, like street props).
- **Roads through lots** (city.js): some street-plan roads run through lots (they don't split the plan's blocks; the
  plan is frozen). A building (kit model) footprint with > 3 % (or 3 one-metre samples) on a carriageway, or a street
  piece on one (parked cars excepted), is left out — no mesh, no collider, no anchor. A massing footprint there is CUT
  by the street (carriageway + pavement, `streets.cutRoad(ring)`): the pieces ≥ 40 m² and ≥ 2.5 m thick stay (2026-12-10:
  dropping whole massing lost the Bellhaven Tower podium). `stats.offStreet = { mass, massCut, massPieces, place, props }`
  (BEL_downtown 0 / 8 / 15 / 2 / 18, BEL_oldharbor 13 / 8 / 9 / 37 / 12); the ground exposes `streets: { inRoad, onWalk, cutRoad }`.

- **Baked polygons**: the carriageway / pavement polygons (the slowest pass) are stored in the layout as `layout.streets`
  (`{ v, key, tile, C, P }`: per polygon its 80 m tile + flat cm rings). `city-layout.mjs` bakes every new layout;
  existing ones: `node pipeline/atlas/streets-bake.mjs [name …]` (no name = all). The key hashes the roads + the pass's
  constants (`STREETS_V`, R, disc sides, tile): on a mismatch the loader works them out again (slow, never wrong) —
  bump `STREETS_V` in city-streets.js when the polygon pass changes, then re-bake. `stats.streets.baked` says which ran.
  Street build per layout ≈ 0.7–1.3 s baked (was 1.4–3.8 s); layouts grow ≈ 0.3–0.8 MB.
- **Roads cut at the layout's edge**: the street plan's roads run on 1–4 km past the layout box into empty land; the
  streets use them only up to `ROAD_PAD` = 150 m beyond the box (a road that leaves and comes back = two pieces,
  `<id>#k`). The layout file keeps the full lines.
- **Bridges (bridge_kit)**: city-ground passes `buildStreets({ …, bridges: KB.stretches })` (city-bridge-kit.js:
  `{ road, from, to, line, half, surfaceAt }`). Over each stretch the street takes away its carriageway, pavement, kerbs,
  gullies, manholes, crossings and signs (the road's own way along t0..t1 + the deck ribbon `half + 4.5`) and draws only
  the asphalt (`half` either side of the bridge axis `line`, not the polyline, which may leave the deck; a regular 2 m grid,
  heights read 0.2 m inside the kerbs and 0.3 m inside the ends, where surfaceAt already falls to the land) and the road
  class's markings at `surfaceAt + 0.02`. The model draws walks, kerbs, railings, lamps. The baked polygons stay
  bridge-free (cut at build time). `stats.bridges` counts them. `onDeck(x, z)` (any deckAt, old bridges too): no crossing,
  stop line or signal on a deck.

Not done: figures stepping up the kerb (needs ground height in the motion engine), street-name blades, bus lanes /
cycle lanes, road wear by traffic.

## Viewer "Xem Thế Giới" (2026-12-10 — `pipeline/atlas/world-view.mjs`, `channel/h3/viewer/world.html` + `world-view.js`)

**Always the newest version, one trusted list (owner 2026-12-10, "chỉ còn 4 khu"):** the list shows one entry per area — the highest stage of it (`<area>_w5` from the block generator over the stand-in `<area>`), with its stage and the time it was made. Group "Bản chuẩn (W5)" = areas whose newest version is W5+ (the standard); group "Cắt cho tập phim (thử) — chưa qua W5" = newest versions still at the stand-in stage (cut-outs the scene compiler makes around a test episode's places, e.g. `BEL_police`); older versions are NOT listed (still open by URL with `exact=1`, shown as "Bản cũ (đang mở)" only while one is open). `layout=<area>` opens its newest version. The page polls `/api/stamp` every 3 s and reloads on the same camera when its layout is rewritten, a newer stage appears or a City Kit model / `wanted.json` / `palette.json` changes (a change is taken once it is still for one poll; while a note is typed it waits behind a button).

The owner's review tool: `Mo The Gioi.bat` (or `node pipeline/atlas/world-view.mjs --open`) → http://127.0.0.1:4324/.
- **The newest start wins (2026-12-11):** a server process reads its file list once; one a Claude session had started hidden
  on 12-10 kept port 4324, the .bat said "đang bận" and closed, and the page ran on the old server (no `build/far` → only
  the 1.6 km area from high up). Now a start on a port held by another `world-view.mjs` stops it and takes the port
  (Windows: netstat + the process's command line; anything else on the port is left alone). The page shows a red line
  under the version when the far city fails to load ("Thiếu phố xa…").
- Any layout in `channel/atlas/build/layout/` (picker; a switch reloads the page, ≈ 9–15 s per city).
- **Bay** (orbit; WASD slides, double-click flies to a point) and **Đi bộ** (eye 1.65 m on `surfaceAt`, so kerbs and
  bridge decks are felt; WASD + pointer-lock mouse, Shift runs; colliders and deep water stop the walker).
- Jump list (bridges, named lots, street names, shop names, pins), a minimap (north = −z up; click = go), the hour
  (half-hour steps) and the weather through ONE `createSky` (its timeline holds 90 s per weather × half hour, so rain
  and clouds keep moving), layer switches (tiles split into models / massing by material, the ground by part), ink on/off.
- The URL keeps the view (`?layout=&mode=&cam=x,y,z,tx,ty,tz&hour=&weather=&hide=`), `&pin=p003` opens a pin.
- **Review pins**: P (or the button) then a click — fly mode — or the crosshair — walk mode. A pin stores the point, the
  mesh it hit (`layer`), the road and lot under it, camera, hour, weather, the note and a 480×270 view, in
  `channel/atlas/review/<layout>.json` + `<layout>/<id>.jpg`; status open / fixed (button), delete.
- **Agents ("xem ghim mới")**: `node pipeline/atlas/world-view.mjs --pins [layout] [--all]` prints each open pin with
  its note, place, mesh, view image path and link; fix, then set `status: "fixed"` + `fix_note` (edit the JSON, or POST
  `/api/pins/<layout>` `{ action: "update", id, status, fix_note }` while the server runs).

## Painted look (owner APPROVED 2026-12-10 — `channel/h3/engine/city-paint.js`)

Owner 2026-12-10: pavements read too flat, grass and soil need texture; reference = two anime painted landscapes (bright
yellow-green meadows with brush-stroke grass, soft colour patches, painted trees). Turned on by `createCity({ look: "painted" })`
(createCity's own default stays `"flat"` for other callers); H3 episodes (director.js, owner 2026-12-10: "bật cho tập H3")
and the viewer use it by default — `world.city.look: "flat"` / viewer `&look=flat` (or the checkbox "Kiểu tranh vẽ") = the old look.
- **How**: the same merged meshes; the painted slots get a `MeshToonMaterial` with an `onBeforeCompile` hook (after
  `map_fragment`, so sky.js wet / snow still runs after it and the toon light bands + ink pass stay). Kit slots are keyed
  `<hex>~p:<kind>` in `buildLevel` (kinds: `grass`, `soil`, `pave` = sidewalk / concrete / stone, `leaf` / `leafdk` = every
  `leaf_*` / `blossom*`); the ground's flat fills (lot grass / soil / concrete / sidewalk colours) take the same kinds on world
  axes (`…:w`) through a wrapped `toon` (city-ground.js unchanged).
- **Grass**: world-space colour patches (fbm ≈ 45 m + 9 m, deep green ↔ yellow-green from the slot colour's HSL), brush
  strokes = noise stretched along two fixed directions blended by a slow mask (a direction that turns with position swirls
  far from the origin), sunlit flecks close up, lighter and softer toward the horizon (110–950 m). Kerb sides a little darker.
- **Soil** (beds, allotments): clods (cellular) + furrows every 0.34 m along the model's long axis (`paintLoc` = model
  axes, one grid for placements that share a rotation).
- **Paving**: kit paving / plaza slabs 0.75 × 0.5 m running bond on the model's axes; paved lots and aprons a 3 m concrete
  grid on world axes; per-slab tone, stone grain, faint stains; joints are anti-aliased and fade when a pixel covers > 4 cm.
  Street pavements (`city-streets.js` PAVE): the drawn texture stays, the shader deepens its joints and slab tones on the
  same 0.9 × 0.6 m grid along the street (`decoratePave`, one line in city-streets.js).
- **Tree crowns** (owner's tree reference 2026-12-10: leaf sprays, yellow-green tops, violet-blue undersides, no outline):
  at LOD 0 / 1 every roughly round leaf part (`leaf_*` / `blossom*`, axis ratio ≤ 2.6, ≤ 6 m; hedges stay) becomes a
  smaller dark core (70 %, none for small surface tufts) + leaf CARDS on its surface: quads cut out by a canvas atlas of 4
  leaf sprays (`alphaTest`, its grey = shade, a shadow pass with the same cut-out), ≈ 2.1 cards / m² near (≤ 90 per ball),
  none buried in another ball. Every card carries the radial normal of the whole crown (an ellipsoid round all its leaf
  parts), so ONE smooth ramp runs over the tree: violet-blue under → leaf green → yellow-green top (blossom never white),
  plus the toon light bands. Crowns take no ink: they are ink masks of a new kind `inkMask: "veil"` (renderer.js: drawn
  after sea / land, its pixels and their neighbours get no line, and it hides what lies behind it from the ink). LOD 2
  keeps the balls with a painted top-light / rim / cluster shader; their vertices (LOD 0 / 1 balls that stay) are pushed
  by a smooth 3-D noise for a broken edge.
- **Grass tufts** (close walking shots): ≈ 23 k instanced clumps of 7 single-triangle blades on a world-locked 0.34 m grid
  around the camera, 26 m radius (fade from 14 m), hidden when the camera is > 22 m above the ground (fly views pay
  nothing). Where blades stand comes from a top-down float mask (112 m, 512²: R = grass on top, G = its height) rendered
  with swapped materials (leaves hidden, so grass under crowns counts) when the camera moves 30 m or every 4 s; a clump
  needs grass at its point and 22 cm around (no blades over a path edge). Wind = two sines along x/z, tips only. Blade
  colour = the lawn colour at its root (`pGrass`), lighter tips; both faces lit as the lawn; no shadow cast, no ink.
- **Check**: `node pipeline/atlas/world-shot.mjs --port <viewer port> --layout BEL_oldharbor_w5 --shots <shots.json> --out <dir>
  [--q look=flat] --tag <t>` → `<t>_<name>.png` (the 3-D view only) + `<t>_timing.json` (GPU frame time: renderFrame
  closed by `gl.finish`, 40 warm-up frames, median of 120, the steadier of two passes).
- **Cost** (2026-12-10, BEL_oldharbor_w5, headless Chrome on this PC's GPU, 1310 × 737, ms per frame, median of 120, two
  rounds each, before → after): park wide 25.1–27.4 → 30.8–35.9 · street 12.5–15.1 → 14.9–15.8 · allotments 14.4–15.8 →
  13.7–22.2 · walk on the lawn 28.6–30.0 → 22.4–40.9 · trees close 7.6–8.3 → 6.6–9.3. Run-to-run noise is ± 8 ms, so the
  real cost is ≈ +3…+10 ms on wide views (≈ +15–35 %), small close up. Load: ≈ 60 k leaf cards in a close view, ≈ 160 k
  in a wide one; 23.4 k tuft clumps; the tuft mask render 1–2 ms every 4 s / 30 m. Fly views above 22 m draw no tufts.
  The flat look itself is already below 60 fps (≈ 25–30 ms) in the wide park view here, so "60 fps in fly mode" is not
  shown by these numbers; check it on the owner's screen (the viewer's HUD shows khung/s).
- Not done: the base lattice's far grass (vertex colours) and the horizon rings stay flat; tufts take no ink and no depth in the
  ink pass (a lawn edge behind blades keeps its line); box hedges (`leaf_dark`) get the lumpy push too.

## Terrain shade (owner APPROVED 2026-12-10, default ON — `channel/h3/engine/terrain-shade.js`)

Ideas from crossps/world-turtle-3js (MIT; its `terrain.py` sun shadow / ambient and its slope-driven cliff shading),
rebuilt for our toon look. The shadow map ends a few hundred metres out, so before this the far land had no shadows and
Mount Corrin read as a flat blob.

- **Horizon map**: for every point of two grids (near = city + horizon.near at 30 m, far = city + 24 km at 300 m) the
  angle of the land's skyline in 16 directions (earth curvature included). In the shader the key light (sun or moon) is
  cut where its elevation is under the skyline in its azimuth (2° soft edge, then the toon ramp makes it crisp). So it works
  at ANY hour and yaw, including time-lapses, with no re-bake. The same angles give the sky's share (ambient occlusion
  × 0.55): valleys and gullies darker, ridges open.
- **Fine normals** for the far land (100 m grid): the far ring is a 300 m mesh with no ridges of its own, so its light and
  its rock follow the land's real normal past the near grid.
- **Rock**: on the land's vertex-coloured material (base lattice + horizon rings), faces steeper than ~33° turn to banded
  rock: ledges by height, cracks near, bands that widen far off (no shimmer). Snow and grass stay on the flats. There is
  never rock inside the layout box, so embankments stay paving.
- **Which materials**: every material made through city.js `toon()` (ground, streets, lots, buildings, trees) takes the
  shadow and hollows. Figures, props, water, tufts and episode prefabs do not: a figure standing in a mountain's shadow
  stays lit (rare, since city stages are mostly flat).
- **Bake**: `node pipeline/atlas/terrain-shade-build.mjs <layout ...> | --all [--stale]` writes
  `channel/atlas/build/terrain/shade/<layout>.{json,bin}` (1.8 MB, 4–9 s per layout; gitignored like the layouts). The
  file is stamped with the terrain (version, seed, layers hash) and the layout frame, and a file that does not match is
  ignored with a warning. Without a file the horizon is worked out at load (~2 s, no fine normals). Filling the far
  land's fine normals at load takes 5–15 s because the terrain's 50 m lattice is filled point by point, so they come
  from the file only.
- **Use** (default ON since the owner's OK 2026-12-10): `createCity({ terrainShade })` — `true` (default) = bake the horizon
  at load, `{ meta, bytes }` = the baked file, `false` = off → `city.terrainShade` (`uniforms.uTsOn` = 0 / 1 at run time).
  - **H3 episodes**: `pipeline/h3/build.mjs` (stageAtlas) bakes a missing / stale file (`--stale`) and stages it beside the
    layout as `assets/city/<layout>.shade.{json,bin}` (episode.mjs copies it per place). `engine/index.js` fetches it into
    `world.city.shade`, and the director passes it on. `world.city.terrainShade: false` turns it off for a scene.
  - Viewer "Xem Thế Giới": fetches the file, with a checkbox "Bóng địa hình"; `?tshade=0` = not built at all.
  - Checked in an H3 build: `_h3_city_test` (Bellhaven) builds, passes the HyperFrames check, and its snapshots draw normally.
- Cost (ALD_river, 1280×720, 2026-12-10): ~2–4 ms more per frame in a street view (~14 → 16–18 ms), nothing on a
  mountain view, and no change to load time with the file.
- Checked: ALD_river at 7:00, 16:30 and 18:20 (Corrin with the shade on vs off) plus a city view: no broken material, no
  shader error. Open: the rock bands can read as contour lines on long gentle faces; the snow line is still the class
  colour per vertex (300 m far off), so the snow edge is soft, not following gullies; lakes / rivers take no mountain shadow.

## Erosion (owner APPROVED 2026-12-10, default ON — `pipeline/atlas/terrain-erode.mjs`)

Hydraulic erosion by droplets over the region's relief, after crossps/world-turtle-3js `tools/terrain.py` (MIT, ideas and
the droplet loop). The noise relief had no drainage: slopes were even "crumpled paper" and the snow cap a smooth ring.
- **Bake**: `node pipeline/atlas/terrain-erode.mjs [--map]` (~45 s) → `channel/atlas/build/terrain/erosion.{json,bin}`
  (gitignored, deterministic): a HEIGHT CHANGE on the terrain's 50 m lattice over the mountains + hills box (Int16,
  5 cm units, capped ±80 m). Droplets run with heights in 500 m units (`hscale`) so the slopes sit where the constants were
  tuned; deposits count at 15 % (`fill`) so valleys keep a V instead of filling the noise pits flat. `--map` writes
  shaded-relief crops `erosion_before.png` / `erosion_after.png`; tuning on a small box: `--box 22,0,42,14 --map --tag _x
  --p capacity=3,erode=0.2,…` (never writes the real file).
- **Masks** (the change is exactly 0 there, checked on 400 k random points + the river banks): towns + 1–2 km, water,
  the coast, river valleys + 0.3 km, lakes + 0.6–1.2 km, the named summits (0.4–1.2 km), land under 20–120 m. So every
  layout, street, quay, water level and peak height stays as the atlas gives it; ~31 % of the region moves > 0.5 m.
- **Use**: `createTerrain(…, { erosion })` adds it before the rivers / lakes / coast are carved. Node tools read the
  region file (`lib.mjs → loadErosion()`; `terrain-build.mjs` region map, `--no-erosion` = without). Cities get their
  crop inside the shade file: `terrain-shade-build.mjs` crops the layout's far box (ALD ≈ 2 MB more, BEL none), stamps
  `erosion_id`, and bakes the erosion first on a machine without it. City-ground reads the file before it builds the land
  (`createCity({ terrainFile })`; the director passes `world.city.shade`, so `terrainShade: false` keeps the erosion).
- Viewer: `?erosion=0` loads `<layout>.noero.*` (baked with `terrain-shade-build.mjs <layout> --no-erosion`) for a
  before / after. Stills: `node pipeline/atlas/world-shot.mjs --port 4325 --layout ALD_river_w5 --shots … --q erosion=0`.
- Seen (ALD_river_w5, Corrin at 16:30 / 9:00): gullies down the flanks, the snow edge breaks into fingers along them; the
  plains round the city do not change. Open: the summit bell (base terrain) is still smooth; at 300 m (far ring) the gullies
  show only through the 100 m fine normals; the range's interior is still noise-crested (short channels, no long valleys).

## Trees out of the camera's way (owner APPROVED 2026-12-10, default ON in H3 episodes — `camera-kit.js treesInView`, `director.js`)

After crossps/world-turtle-3js, which clears its scatter out of the camera corridor. Street trees (`street_kit` piece
`tree`, ~4.7 k in Bellhaven downtown) are props without colliders, so the camera avoidance (`avoidCity`: buildings + land)
never saw them: a crown in front of the lens or between the camera and a face stayed in the picture.
- **When**: the director, right after `avoidCity` has moved the kit cameras (the final set-ups decide). Every camera shot
  (kit and hand-placed) is sampled 7 times; a tree is left out when its crown or trunk cuts a sight line from the camera
  to a subject's head / chest (`line`; hand-placed shots: to the look point), when it stands within ~one crown + 6 m in
  front of the lens inside the picture's width at crown height (`lens`), or when the camera is inside its crown (`inside`).
- **Whole scene**: a tree out for one shot is out for every shot of that scene (never popping between shots, owner rule
  "one place = one take"); other scenes / places keep it.
- **Crown size**: the tree's own built bounding box (crown centre turned with the tree: windswept / spreading crowns sit
  off the foot; trunk tested at the foot), the far LOD's box inflated 25 %; `city.treesNear(x, z, r)` lists them.
  `city.dropItems(idxs)` rebuilds the touched tiles without those placements.
- **Switches**: `world.city.clearTrees: false` = keep every tree; a camera shot's `trees: "keep"` = not counted;
  `world.city.treeReach` (default 450 m round the scene origin). The director logs `[H3 city trees]` (left out / of, per
  tree: why, shots, scene x/z) and returns `cityTrees`.
- Checked: `episodes/_h3_tree_test` (copy of `_h3_city_test` with a hand-placed camera behind a street tree, 2026-12-10):
  off → the crown fills the first shot; on → the tree is gone, both people in view; the same tree is also absent in the
  second shot (it stood in the background there); the third shot is unchanged. Open: only `street_kit` trees count (park
  and grove trees are placed as the same piece); planters, lamps and trees drawn inside other models are not cleared; a tree that only brushes the frame edge from the side is kept.

## Land trees (owner APPROVED 2026-12-10, default ON — `channel/h3/engine/land-trees.js`)

The countryside round a city (woods, copses, hedgerows, lone trees), scattered by BIOME (the terrain class) × CLUMP noise,
after crossps/world-turtle-3js. Before this the land past the city was bare colour (a flat green plain from the air).
- **Where**: from the layout + 400 m (inside that the city's own street / park trees) out to 16 km, on forest, hills, land,
  farm and marsh only (never water, beach, rock, snow, town); none above the treeline (~1.5–1.85 km) or on faces steeper
  than ~35°; conifers from ~500 m up and in parts of the woods. The rest of a city past its layout is `urban`, so in
  practice the trees start where the town ends (ALD ~6 km; BEL / KES ~12 km).
- **Density per class**: forest 0.9 with clearings; hills scattered groves + hedgerows; land copses + hedgerows + a few lone
  trees; farm hedgerows round the fields; marsh a few willows. Clumps = two octaves of simplex (~0.45 / 0.16 km);
  hedgerows = thin ridges of another noise. The lattice is GLOBAL (atlas km), so a tree stands in the same spot whichever
  layout bakes it.
- **Two tiers** (a tree at 6 km is 1–3 px wide; single trees further out would shimmer in a render): NEAR (< 8 km from the
  layout centre) single trees on a 20 m lattice — a broadleaf crown on a trunk, a conifer of two cones, a willow; FAR
  (8–16 km) groves on a 70 m lattice — 3–4 overlapping low domes / cones per grove.
- **Bake**: `bakeLandTrees` runs inside `terrain-shade-build.mjs` (classAt on a 100 m grid, exact only on class edges:
  ~2.5 s for ALD) and rides in the layout's terrain file (`trees_pos` float32 + `trees_attr` kind / size / turn / tone;
  ALD 94 k trees = +1.4 MB, BEL ~0.5–1.5 k, KES ~1.9 k); stamped `trees_v` so `--stale` re-bakes on a change.
- **Draw**: `buildLandTrees` → instanced meshes per kind × 2 km chunk (culled), one shared vertex-colour toon material
  (trunk / shade tones × the instance's leaf colour), terrain-shaded (mountain shadows fall on the woods), ink-free with
  `inkMask: "land"`, fogged like the land. Cost at 1280×720 (ALD): +0.5 ms on a wide country view, nothing in the street.
- **Switches**: `createCity({ landTrees })` (default true); H3 `world.city.landTrees: false`; viewer `?ltrees=0`. No
  file = no land trees. They are never in a camera's way: scenes stand inside the layout, the trees start 400 m out.
- Seen (ALD_river_w5): the flat plain south of the city becomes woods with clearings, dark conifer stands and groves to
  the haze; the forest edge from 900 m reads as a treeline of trunks and crowns; the street / river views are unchanged.
  Open: no autumn / blossom colours; the groves are the same 4-lobe shape turned and stretched; orchards / vineyards / field
  crops are not drawn; the wider city past the layout is still bare `urban` ground (no street trees there).

## Land rocks (owner APPROVED 2026-12-10, default ON — `channel/h3/engine/land-rocks.js`)

"Cliff sowing" after crossps/world-turtle-3js: outcrops on the steep faces, so the mountains get relief and a broken edge
on top of the ground shader's rock strata ("Terrain shade").
- **Where**: slopes steeper than ~23° (all rock from ~45°), in LEDGES that follow the contour at a few heights (a sine of
  the height, wobbled by noise — the same idea as the painted strata) and clumped by noise; a few loose rocks below them
  from ~950 m. Above the snow line (~1.9–2.05 km) only sheer faces (> ~40°) show rock, frosted grey. Never on water, in
  towns or inside the layout + 400 m. Of the cities only Aldercrest has mountains within 24 km (~2.5 k rocks; BEL / KES 0).
- **An outcrop** = 1–4 faceted rocks (displaced icosahedra, 3 shapes, flat-shaded, tops lighter) strung along the contour,
  leaning ~75 % with the face, a third sunk. Tiers by distance from the layout centre: < 8 km boulders 1.5–6 m (25 m
  lattice), 8–16 km 6–18 m (60 m), 16–24 km crags 15–45 m (110 m) — a rock stays a few pixels wide.
- **On the drawn land**: past the near ring the land is a 300 m lattice whose surface can sit tens of metres off the exact
  height on a slope; `land-trees.js drawnHeight()` gives the height of the triangle actually drawn (same lattice, diagonal
  and drop), used by the rocks and, since trees v3, by the land trees.
- **Bake / draw / switches**: `bakeLandRocks` in `terrain-shade-build.mjs` (~1–2 s; `rocks_pos` + `rocks_attr`, stamped
  `rocks_v`); `buildLandRocks` = instanced per shape × 3 km chunk, the shared vertex-colour toon material (terrain-shaded),
  ink-free. `createCity({ landRocks })`, H3 `world.city.landRocks: false`, viewer `?lrocks=0`. Cost: within noise (~0–1 ms).
- Seen (ALD_river_w5, Corrin at 14:00 / 16:30): outcrops along the gullies and the snow edge, a clean summit. First pass
  (an even spatter, dark rocks on the snow dome) read as dirt — hence ledges, clusters and the snow rule. Open: no scree
  fans at the foot of faces; no cliffs as such (a sheer wall needs its own model: Thornwood sea cliffs).

## Water reflections + land shadow on water (owner APPROVED 2026-12-10, default ON — `channel/h3/engine/water-reflect.js`)

- **Reflection**: ALL the water (the city's sea grid, rivers, lakes, both horizon rings' water, the sea frame) mirrors the city, bridges,
  land and sky. A mirrored camera with an oblique near plane at the water (three's Reflector method) renders the scene at
  1/3 size into a half-float target, once a frame, from the `onBeforeRender` of the first hooked water mesh the frame
  draws — so it works in any render loop (H3 director, viewer) and costs nothing when no near water is in view; passes
  with an override material (the ink composer's masks / normals) never trigger it. Since 2026-12-11 the far water (the
  300 m ring, the sea frame out to 100 km) mirrors too: with the old fixed day sheen it glowed pale grey at night round
  the dark near water — from a high camera the near water read as a dark rectangle (KES Narrows at 900 m, 21:30). The
  one pass a frame serves every piece; far water now carries the far city's lights.
- **Look** (water.js `SBP_REFLECT`): wobbled by the waves (less far off), smeared up and down over 9 taps — a lit
  window or lamp at night becomes a vertical streak — mixed 28 % straight down to 60 % at a grazing view, never over
  foam; the wave streaks stay on top. With the reflection the uSky sheen drops to a trace: the reflection carries the sky
  of the hour (the old sheen was a fixed day colour, so night water used to glow pale grey).
- **Level**: the level mirrored = the first water ahead of the camera (`levelAt` in city-ground.js); water above / below it
  (the ALD river falls ~7 m across the city) is corrected in the shader by its own height (mirror world shifted 2Δ).
- **Left out of the reflection** (cost): ground streets / kerbs / marks, street furniture, land trees / rocks, anything
  with `userData.noReflect`. The far city LOD stays (leaving it out lost a whole bank of towers in ALD).
- **Shadow on water**: the water materials take the terrain shade (light only) — a lake in a valley at dusk goes dark
  with the land round it, and its sheen and reflection dim with the sun (`tsSun`, the first directional light over
  the skyline; terrain-shade.js defines `TS_SHADE`).
- **Switches**: `createCity({ waterReflect })`, H3 `world.city.waterReflect: false`, viewer `?wrefl=0`; at run time
  `city.waterReflect.enabled = false`. Cost: +4 ms (KES harbour view) to +10–15 ms (ALD, both banks of towers in view)
  a frame on top of 13–25 ms; it runs only when near water is in frame.
- Seen (ALD river day / dusk / night, BEL harbour, KES canal day / night): towers on both banks mirrored and wobbled,
  pink dusk sky in the river, window streaks at night, the KES bridge in the canal.

## Far city (2026-12-10/11, default ON, AWAITING the owner's look — `channel/h3/engine/city-far.js`)

Owner 2026-12-10: "cảnh trên cao (máy bay) chỉ xem được 1 khoảng thì sẽ bị cụt bản đồ". A layout draws its buildings in
one 1–1.6 km area; past it the land went on to the horizon but the city was flat grey. The far city draws every atlas lot
round the layout (all six cities, 26 km) as plain massing by the lot's use, so a plane / helicopter / rooftop camera sees
whole cities, the river towns on both banks and the next city along the coast.
- **Bake**: `node pipeline/atlas/far-city-build.mjs <layout …> | --all [--stale]` → `channel/atlas/build/far/<layout>.{json,bin}`
  (≈ 0.8–1.9 MB: every lot of `build/lots.json` within 26 km of the layout's centre that the layout does not draw itself,
  polygon simplified to 1.5 m, Int16 layout metres, zone / kind / city / height hint from a landmark's "N floors" / tower name / seed).
  The H3 build bakes it (`--stale`) and stages it as `assets/city/<layout>.far.{json,bin}` (index.js loads it);
  `world.city.far: false` = off. Viewer: loaded beside the layout; `?far=0` = off (before / after).
- **Massing** (the near layout's mix, `city-layout.mjs`, as boxes): houses with gables and yards, rows, shopfronts,
  mid-rises, apartment blocks, sheds / warehouses, container rows, churches with a spire, landmarks (a tower on a podium
  when its name says so); towers only from a block's core step (half the downtown / office blocks, a quarter of the apartment
  blocks), skins = pale glass / render / stone / a few dark glass; every colour from the City Kit palette and the lot's
  city theme. Lot ground = yard grass / paving / park green, so the streets read as the gaps between blocks.
- **Levels**, 1 km tiles built when first needed (like the city's tiles): < 1.2 km every building along the fronts;
  < 4.5 km each front as long segments; beyond, the block's ground in its roofscape colour + one prism for mid-rise
  blocks — towers stay at every level (the skyline). Tiles past `camera.far` are not built (a street scene with fog at
  1.45 km builds only the few round it). Distance counts the camera's height (× 0.6 over 40 m), like the city's LOD.
- Sits on what is really drawn: the layout's ground lattice in its 260 m pad, else the horizon ring under it (30 m / 300 m
  grid, `max(h + drop, 1)`, cells split like city-ground.js) — lots 0.3 m over it, walls from the lowest corner.
  Ink-free like the land rings (`inkMask: "land"`); its own vertex-colour material (`#fdfdfd`), never the rings' `#ffffff`
  (terrain shade paints rock on that one's steep faces); takes the land's shadows; no shadow casting.
- Cost (BEL downtown, 1600×900, RTX): +4–5 ms a frame at 700 m / 2 km, +2 ms at 250 m; ≈ 1 M triangles when the whole
  region is in view; a lot file parses in ≈ 40 ms.
- **Pass 2 (2026-12-11, owner: fix night / low passes / park trees):**
  - *Facade shader* (`patchFacade`, one material `#fdfdfd~far`): every wall draws its windows from a per-vertex
    `farb` (ground height, facade kind, random) + its own position — houses (small windows), flats (grid), shops (shop
    glass on the ground floor), offices (ribbons), towers (curtain wall), sheds (panel lines), civic (grid); storey lines.
    Far away the pattern fades to its average tone (`fwidth`, no shimmer).
  - *Night*: the shader's `farLit` = the lit windows (≈ 38 % of a lived-in building's windows, half of a house's, most shop
    fronts; a quarter of the buildings stay dark; far away it keeps floor / wing patches, dimmer); sky.js lights it as glow
    kind `"far"` (`#ffd38f`, 0.7). On when `farGlow` (default = `massGlow`: an episode with a sky, not under a blackout);
    the viewer turns it on.
  - *Low passes*: level 0 flat roofs carry 1–3 plant boxes / stair heads (taller buildings more); with the windows a
    150 m pass reads as streets of buildings, not lids.
  - *Trees* (levels 0 / 1, instanced crowns of `land-trees.js` on their own white `#fefefe` — the rings' `#ffffff`
    painted crown sides as rock): parks = loose edge trees + 1–4 clumps round an open lawn (never a grid, owner rule);
    yards behind houses / rows; conifers by city (ALD 40 %, THW 35 %, IRV 15 %, else 8 %); level 1 keeps 45 %. Level 2
    parks take the canopy's colour. ≈ 400 trees in the near tiles, ≈ 20 k at level 1 (BEL downtown, street camera).
  - Viewer `?live=0` = no auto-reload (world-shot.mjs passes it: another session writing a kit model reloaded stills away).
  - Cost: night / day at 700 m ≈ 34–37 ms a frame (was ≈ 40 with pass 1 at the same view; the viewer's GPU varies ±5 ms);
    150 m ≈ 5 ms.
- **Pass 3 (2026-12-11, night lights + traffic — GTA's "distant lights" trick: each light one dot, no post, no car):**
  - *Data*: far file **v2** — the roads follow the lots in the same `.bin` (`meta.n16` = lots, `meta.r16` = roads,
    `road_cls`): every city street of `build/streets/<CITY>.json` + the atlas roads between the cities (dropped where a
    city street runs), cut at the layout box (the layout lights its own streets) and at the reach. BEL downtown ≈ 9.6 k
    roads / 14 000 km. A v1 file still loads (no lights).
  - *Runtime* `channel/h3/engine/city-far-lights.js`: street lamps (sodium orange on freeways / arterials both sides,
    warmer white on local streets one side then the other, 5 % dead; between the cities `highway` / `road` are dark)
    + car dots (white heads toward the camera, red tails going away; per class spacing / lane / speed; an open road's
    car fades out 25 m before its end and comes back). One soft additive dot each; under ~1.5 px it dims instead of
    shrinking; fog dims it. ≈ 420 k lamps + 66 k cars round BEL downtown.
  - *Time*: the cars' place = f(t) (`city.setTime` → `far.setTime`, seekable: same t = same picture); `sky.js` calls
    `far.setNight(k)` (the lit windows' curve) after it, which places the cars — only at night (≈ 3.7 ms CPU for 66 k).
    Day = not drawn. Off with the far city's lights (blackout / no sky); `world.city.farTraffic: false` = lamps without cars.
  - Cost: night 700 m ≈ +3–5 ms GPU; 2 km ≈ 7 ms a frame in the viewer.
- **Pass 4 (2026-12-11, owner: "bổ sung những gì còn thiếu"):**
  - *Light pools*: each lamp throws a soft warm disc on the ground (instanced flat quads, additive, polygon offset;
    radius 11 m on lit-both-sides roads, 8.5 m on local streets; faded out from 3.5 to 9 km). Lamp heads now hang 1.5 m
    out over the road on their arm. The module is `createFarStreets` (city-far-lights.js) — built from the roads even
    without lights, so the near furniture stands by day too.
  - *Near furniture (level-0 tiles, < 1.2 km)*: a lamp post (pole + arm + head) under every lamp, and cars parked along
    the kerbs of local streets (60 % of the kerb, 3.3 m off the centre), arterials (40 %, 7.6 m) and drives — instanced
    body + cabin, 10 car colours, the same cars whenever a tile is rebuilt (seed per road × tile).
  - *Ground floors* (facade shader, near only): front doors (houses ~1 bay in 3, flats / offices / civic now and then;
    wood or dark glass), roller doors on sheds, a muted coloured fascia over ~half the shop fronts (a plain band, never a
    sign template).
  - *Shader fixes*: the window hash no longer uses sin() (cells numbered ~20 000 lost precision), and the building
    id / kind are `flat` varyings — interpolated, their tiny error flipped the lit-window hash per pixel (lit windows near
    the camera came out speckled; checked: no coplanar walls between buildings, 0 pairs in 3 tiles).
  - *Gate* `pipeline/h3/cam-gate.mjs` **[CAM_FAR_LOW]** (advice): a camera under 80 m over the far city (outside the
    layout's box, within 150 m of a far lot) — put a layout under that stretch (world.city.layout / origin) or fly higher.
  - Cost: a 60 m pass over far blocks ≈ 2.5 ms day / 6.5 ms night a frame.
- **Pass 5 (2026-12-11, owner on a wide night view: "còn hơi ít nhà cao tầng" + some buildings melt into the scene):**
  - *More high-rises*: a core tower on 85 % of downtown blocks (was 55 %), 60 % of office / mixed blocks (35 %), a
    residential tower on 45 % of apartment / dense blocks (25 %); a block over 9 000 m² can take a second one (60 % odds,
    ¾ height); commercial streets take more mid-rises (shop 5 : mid 2). Heights: mid 20–52 m, block 14–30, residential
    tower 55–125, office tower 80–210.
  - *Reading the blocks apart* (facade shader; the walls carry `fare` = u along the wall, its length, its top): a tone by
    the way a wall faces (a fixed light from the south-west, any hour), a darker foot (contact), a thin dark line at each
    corner and a light parapet line at the top — one or two pixels wide (fwidth), dropped past ~4 m a pixel so a far
    carpet of outlines never turns to noise; roofs a lighter cap.
  - *Night*: a faint cool "moonlight" (emissive, `uFarNight` from `far.setNight`, so also under a blackout) on roofs,
    parapets and the lit side — the roofscape reads over the dark streets. Tuned down once: at 2.5× the far city looked
    snowed-over next to the darker layout.
  - Stills: `channel/atlas/build/look/far_city/18_*` (night 700 m before | after), `19_*` (day), `20_*` (day 150 m).
- **Not yet**: a street-level camera far outside the layout still sees simple massing (no signs, kerbs, real props) —
  CAM_FAR_LOW warns; under ~30 m always put a layout there.

## Not done yet (next W6 passes)

- Figures walking on slopes (motion engine ground height, foot IK on uneven ground) — then the stage need not be level.
- Streets: figures stepping up the kerb — see "Streets (W6 pass 3)".
- Street plan v2: some roads run through lots (the lot cutter only knows the block faces); city.js leaves out what
  stands on them — the next atlas version should cut lots by every road.
- Bridges: rail on bridges and on the ground, tunnels and their portals, the dam. The kit bridges block cameras and
  figures and carry `ground: "follow"`; still open: chains of graded units for crossings > 400 m / curved roads, a
  side branch joining a kit deck (Bay Expressway → Narrows: old viaduct, the kit railing crosses its end), roads that
  stop in the water (old deck), vehicles on decks (not grounded), far stays alias into dotted lines. A named bridge cut
  by the layout edge can be offset sideways from the city road that carries it (the street plan's road and the atlas
  line differ by up to ~200 m).
- Street plan v2 issues seen from the ground (frozen plan: not fixed here): Ironvale's Ellingridge Avenue runs 9.4 km
  inside the Greywater River (and ~80 more wet road pieces there) — it becomes a long girder deck; a few Kestrel lots
  lie past the shore (not drawn).
- Quays on lakes; slipways, steps down to the water, moored boats; the piers' look (warehouses, cranes) is W5 / kit.
- Cliffs (Thornwood sea cliffs); land trees: "Land trees" above. Rock on steep faces + land shadows: "Terrain
  shade" above.
- Water (reflections + land shadow: "Water reflections" above): a wake behind boats, foam round single piles and bridge piers, lake shore
  foam; tides / floods for stories (the causeway "floods").
- polygon-clipping is vendored for cutting water and lots to boxes in the block generator (W5) — not used yet.

## Tunnels & Graded-Unit Bridge Chains (implemented 2026-12-11 — see [`docs/tunnels-and-chains.md`](tunnels-and-chains.md))

- **Graded-unit bridge chains (`channel/h3/engine/city-bridge-kit.js`)**: river crossings `> 400 m` or curved crossings with lateral deviation `> 30 m` (and side branches ending within 28 m of an existing kit deck) are built as graded chains (`<= 4.5%`) of `bridge_kit` `viaduct` units joined by mitered trapezoidal wedges (`KB.wedges`), with continuous polyline road surfacing in `city-streets.js`.
- **Tunnels (`channel/h3/engine/city-tunnels.js`, `city-ground.js`, `city.js`, `director.js`, `rail.js`)**:
  - `terrain.tunnels` (from `atlas.features` in `city-layout.mjs`) and `layout.tunnels` generate bore interiors, ribs, `lamp_glow` lights, headwalls, wing retaining walls, and approach open-cuts (`groundAt` deformation + `skipBaseTri` mouth cut-out), while removing covered surface streets above road tunnels (`stretches`).
  - `director.js` supports `ground: "tunnel"` (`city.tunnelAt`); `rail.js` builds procedural curved tunnel bores for `rails[].tunnels`.
