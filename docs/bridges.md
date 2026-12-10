# Bridges — design standard (W6 / W8, draft for owner approval 2026-12-10)

Owner 2026-12-10: bridges are big, important structures, and characters often cross them in scenes. They are
planned and built with care: detailed, believable, walkable. This page is the standard every bridge follows: the
`bridge_kit` City Kit model, the engine that places it, and any agent that adds a bridge. Proportions come from real
structures (ratios in the tables); each named atlas bridge has an identity of its own (§6).

The look stays the channel's: flat palette colours, bold ink outlines, no text, logos or numbers on any part. A name
plate is a plain coloured board. Thin parts (bars, hangers) simplify with distance (LOD, §8) so the ink never turns to noise.

## 1. Cross-section (what a person walks on)

Every bridge carries the road's own right of way. ROW and WALK are from `city-layout.mjs`; the carriageway is ROW − 2 × WALK.

| Road class (ROW) | On the bridge, each side, from the kerb outward |
|---|---|
| lane (9) | carriageway 6 · kerb 0.13 · sidewalk 1.2 · railing zone 0.3 |
| local (13) | carriageway 7 (2 lanes) · kerb · sidewalk 2.5 · railing zone 0.5 |
| drive (18) | carriageway 12 · kerb · sidewalk 2.5 · railing zone 0.5 |
| arterial (22) | carriageway 13 (4 × 3.25) · vehicle barrier 0.5 · sidewalk 3.0 · railing zone 0.5 · fascia 0.5 |
| freeway (34) | 2 × (inner shoulder 1.0 + 3 lanes × 3.6 + outer shoulder 3.0) + median barrier 1.0 · service walk 0.8 · barrier 0.5 |

**Sidewalk**
- 0.13 m over the carriageway, the same KERB as the streets (`city-streets.js`), so a figure walks off the street onto the bridge without a step.
- Paved in `sidewalk`, with a 0.25 m kerb stone.

**Pedestrian railing**
- 1.10 m over the sidewalk. Posts every 2 m.
- Top rail 0.08 m, plus either vertical bars at 0.12 m or a mesh panel. On a stone or concrete bridge: a solid parapet 1.10 m high, 0.3 m thick, with a coping.
- Never lower than 1.10 m over the walking surface (the gate checks it).

**Vehicle barrier** (arterial and up): a 0.8 m concrete safety-shape or a steel guardrail between road and sidewalk.

**Lamps**
- Every 30 m on each side, staggered by 15 m.
- 9 m poles with one arm over the road, standing in the railing zone.
- On cable-stayed and suspension bridges they stand on the median, or the deck is lit from the railing.
- No lamp in a cable plane.

**Drainage and joints**
- Scuppers along the kerb every 10 m, and a downpipe on each pier.
- A steel finger expansion joint (a 0.4 m dark strip, 15 mm proud) across the deck at each abutment and at each end of a continuous unit.

**Deck edge**: a fascia band 0.6–1.2 m deep (concrete or painted steel) — the line that reads from afar.

## 2. Substructure (what holds it up)

**Piers in water**
- A pile cap shows 0.5 m above the water.
- On it: round columns (Ø 1.2–2.0 m, 2–3 per pier) or a wall pier with a pointed cutwater upstream.
- Then a cap beam, then bearings (0.6 × 0.6 × 0.3 blocks) under each girder.
- A downpipe on the face.

**Piers on land / viaducts**: a single tapered oval column with a flared hammerhead, or twin columns for wide decks. Spacing as in the tables.

**Abutments**
- A front wall from the ground to the bearing seat, and wing walls splayed 45°, 8–12 m back.
- The approach embankment behind them is faced with stone revetment at 1:1.5.
- At a city quay the abutment stands behind the quay wall line. The quay walk passes under the first span where the clearance allows (≥ 2.5 m), so a scene can be staged under the bridge.

**Stairs**
- On a city bridge whose deck is more than 2.5 m over the quay apron: a stair flight beside the abutment, from the quay up to the sidewalk.
- 2.0 m wide, rise 0.17 × tread 0.30, a landing every 12 steps, handrails both sides.
- Walkable (`walk` surface) — the usual way a person comes off a quay onto a bridge.

**Clearance over the water** (deck underside, as in `BRIDGE.clear`):
- streams 3–6 m;
- city rivers 7–12 m;
- bay navigation channels 45–65 m.

The deck rises at ≤ 5 % to reach it; the gate checks ≤ 6 %.

## 3. Superstructure by kind (ratios from real bridges)

L = span between supports, M = main span.

| Kind | Where | Proportions | Parts drawn |
|---|---|---|---|
| **girder** (plate / box) | spans ≤ 45 m, small rivers, canals | depth ≈ L/20 (min 1.2 m); 1–3 spans | steel: 4–6 I-girders at 2.5–3 m with diaphragms; or a concrete box with sloped webs; fascia; piers per §2 |
| **viaduct** | freeways, long approaches, Greywater Viaduct | spans 45–55 m; box girder depth ≈ L/18; wing overhangs 3 m | box with sloped webs (`profile`), single tapered columns, hammerheads, bearings, joints every 4–5 spans |
| **tied arch** (through) | city rivers, spans 60–400 m | rise ≈ L/5.5; rib depth ≈ L/70; hangers every 6 m | two ribs (straight or leaning 8° inward), knuckles at the springs, tie girders 1.8 m deep at the deck edges, hangers, a portal over the road ≥ 5.5 m clear, K-bracing every second panel, floor beams |
| **deck arch** | deep valleys, high clearance | rise ≈ L/4; columns every 10–12 m on the arch | arch ring under the deck, spandrel columns, deck on top (sidewalks edge to edge) |
| **truss** (through) | rail and old roads, spans 50–150 m (Ironvale) | depth ≈ L/8 (camelback: top chord curved, ≈ L/7 at mid); panels ≈ depth | chords, verticals, diagonals (Pratt or Warren), gusset nodes, portal frames at the ends, top lateral X-bracing, floor beams + stringers; continuous over piers for multi-span |
| **cable-stayed** | bay crossings (Bay Bridge) | tower height over deck ≈ 0.22 M; side spans ≈ 0.4 M with 1–2 auxiliary piers; stays 10–15 m apart on the deck, semi-harp | towers inverted-Y or A (concrete), two stay planes anchored at the deck edges, stay saddles high on the towers, a steel box deck 2.5–3.5 m deep, backstays to the end piers |
| **suspension** | the widest crossings (Narrows) | sag ≈ M/10; side spans ≈ 0.35 M; tower height over deck ≈ sag + 4 m; hangers in pairs every 18 m | towers with 3–4 portal struts (classic steel, set-back legs) and saddles, two real curved main cables (Ø ≈ 0.9 m, round), cable bands, hangers, a stiffening truss deck 7–8 m deep, anchorage blocks (on shore or on an artificial island), approach viaducts |
| **lift** | ship channels (East Channel) | lift span ≤ 110 m; towers ≈ 52 m over the deck (clearance raised ≈ 45 m) | two steel towers with a machinery house and sheaves on top, counterweights in the towers, the lift span as a through truss (states `down` / `raised` for a scene), an operator house on a pier, girder approaches |
| **causeway** | low crossings that flood (Narrows Causeway) | deck 2.5 m over the water; slopes 1:2 | embankment with rock revetment, a low girder bridge at each channel, culverts every ~400 m, the rail track on its own bench beside the road, guardrails, lamps every 50 m, flood-depth posts |

## 4. Choosing the kind of an unnamed city bridge

The span over the water (from `pickKind`, kept) and the city's style decide.

| Span | Kind |
|---|---|
| ≤ 45 m | girder |
| 45–150 m | truss or tied arch |
| 150–400 m | tied arch |
| freeway over 140 m of water | viaduct |

City styles (whole styles, chosen per city, varied by seed):
- **Aldercrest** (river city): painted steel tied arches; stone-clad piers.
- **Ironvale** (industrial): riveted dark trusses.
- **Bellhaven** (metropolis): modern concrete boxes and arches.
- **Kestrel**: concrete girders.
- **Saltmere / Thornwood**: lighter timber-coloured trusses on small streams.

## 5. Where a scene stands (anchors and walk surfaces)

The model returns `walk` surfaces: carriageway, both sidewalks, stairs and landings — polygons with heights along the deck's grade. Its colliders are railings, barriers, towers, piers and lamp poles. Its anchors:

| Anchor | Where |
|---|---|
| `end_a`, `end_b` | the deck ends on the sidewalk |
| `mid_l`, `mid_r` | both sidewalks at mid-span |
| `stair_top`, `stair_foot` | the stair, at deck and at the quay |
| `under` | on the quay under the first span |
| `tower_base` | cable-stayed, suspension, lift |
| `view_side` | a camera spot on the bank, broadside to the bridge |

Standard shots, checked on the city-view sheet:
1. walking on the sidewalk, eye level;
2. mid-span looking along the deck;
3. under the span from the quay;
4. broadside, the whole bridge;
5. from the air.

## 6. The named atlas bridges

| Bridge | Kind and identity |
|---|---|
| **Bay Bridge** (7.4 km, Saltmere–Bellhaven) | cable-stayed main span 650 m, two inverted-Y concrete towers ≈ 145 m over the deck, white stays; side spans 260 m; the rest approach viaducts, 55 m spans. 6 lanes (freeway section: median barrier, safety-shape barriers) and a 3.5 m walk/cycle path on BOTH sides (step 3: symmetric, so a scene can use either side). Clearance 55 m |
| **Narrows Bridge** (4.7 km, Bellhaven–Kestrel) | suspension main span 1280 m, sag 128 m; classic steel towers with set-back legs and four portal struts, painted (theme accent); stiffening truss deck; side spans 450 m; anchorages on artificial islands; approach viaducts. 4 lanes and 2 sidewalks. Clearance 60 m |
| **East Channel Bridge** (4.6 km, Bellhaven–Thornwood) | lift span 110 m between dark-green steel towers; girder approaches. 4 lanes and 2 sidewalks. Clearance 12 m (45 m raised) |
| **Narrows Causeway** (4.1 km) | embankment with 2 lanes and a single rail track; three low girder bridges at the channels (placed by the engine as `girder` bridges between causeway units, step 4); floods in stories |
| **Greywater Viaduct** (2.05 km, Route 1) | concrete viaduct, single oval columns, 50 m spans, 4 lanes; over the river a 120 m haunched box main span |
| **Ironvale River Bridge** (1.56 km, Route 1) | three-span continuous steel through truss (camelback), 120 m spans, over the river; girder approaches |
| **Aldercrest Dam crest road** | no bridge structure: a road on the dam (the dam itself is W6 later) |

Each named bridge keeps its identity wherever it is seen. Inside a layout it is aligned to the road that carries it; outside, to the atlas line. It is one continuous structure: no step, and no stub where the city road takes over.

## 7. Colours (palette slots only)

| Slot | Used for |
|---|---|
| `concrete` | piers, towers of concrete bridges, decks, abutments |
| `metal` / `metal_dark` | bare or galvanised steel, railings, lamps |
| `accent` (theme) | painted steel of named bridges and city arch/truss styles: one colour per bridge |
| `asphalt` | the carriageway |
| `sidewalk` | walks and stairs |
| `trim` | kerbs, joints, copings |
| `lamp_glow` | lamp heads |
| `stone` | revetment, stone cladding, anchorage islands |
| `cable` | stays, flood posts (off-white) |
| `steel_green` | East Channel's towers and lift span |

## 8. Levels of detail

LOD 0 (near, ≤ 230 m):
- railing bars or mesh;
- lamps with heads;
- bearings, joints, scuppers and downpipes;
- round hangers and stays;
- gussets;
- stair treads.

LOD 1 (≤ 650 m):
- railing as posts plus two rails;
- lamps as poles;
- no drainage;
- hangers and stays as thin bars;
- stairs as a ramp-shaped flight.

LOD 2 (far, and every named bridge beyond 2.5 km): the silhouette only:
- deck band;
- piers;
- towers;
- arch ribs or truss outline;
- main cables;
- a stay fan as a few lines.

A long bridge is built as units of ≤ 300 m (between expansion joints), so the nearest units get LOD 0 and the rest stay light.

## 9. Gate (`bridge-check`, with `model-check`)

**Proportions and dimensions**
- Clearance per kind; ratios inside the ranges of §3.
- Railing ≥ 1.10 m over every walk surface beside it; sidewalk ≥ 1.8 m (lane class ≥ 1.2 m).

**Supports and attachments**
- Every pier reaches the bed (stops 0.6 m under the water) or the ground.
- No cap or bearing without a column under it; no part floating (each touches another part, the ground or the water).
- Cable, stay and hanger ends sit on a tower or a deck within 5 cm.

**Walking surface**
- Walk surfaces continuous: no step > 2 cm except a kerb or a stair riser; grade ≤ 6 %.
- The deck meets the street at both ends within 2 cm.

**Picture quality**
- No coplanar faces closer than 10 mm (owner H3 rule).
- LOD budgets per unit.

**Commands (step 2, 2026-12-10)**
- `node pipeline/atlas/model-check.mjs bridge_kit [--stress=200]` — budgets (group `bridge` 45 000 / 8 000 / 800), LODs,
  coplanar boxes, footprint, walks identical at every LOD, variety.
- `node pipeline/atlas/bridge-check.mjs [--stress=200] [--verbose]` — every sample + a grid of kind × road × size × stairs
  (+ N random sets) at LOD0: walks join (≤ 2 cm) and climb ≤ 6 %, risers 15–19 cm, sidewalk 13 cm over the road (the
  streets' kerb), flat at both ends, a ramp foot at street level; railing tops ≥ 1.10 m over the walk they guard, their foot
  on it; clearance over the channel; caps on columns / walls, columns on pile caps, wet piers to the bed, dry piers founded,
  bearings between a cap and the superstructure; hanger ends on the arch / deck (≤ 5 cm); nothing floats; arch rise
  L/4.5–L/7, truss depth L/6–L/11 (pony ≥ 3 m), girder depth ≥ L/25 and ≥ 1.0 m (approach girders are sized ≥ L/20).
- `node pipeline/atlas/model-preview.mjs bridge_kit` → `channel/atlas/kit/preview/bridge_kit.png`: the bridge sheet
  (`channel/atlas/kit/bridge-preview.js`) — every sample from the air, the standard shots of §5 with 1.83 m figures on the
  walks, the other kinds at eye level, LOD0/1/2, six city themes; river and quays continue past the footprint.

**Commands (step 3, 2026-12-10)**
- `model-check` also runs `meta.fit(p)` first (kit: `buildModel` too): impossible sets are made sane — a pylon piece only
  for cable-stayed / suspension and at least the system of a 120 m main span; a lift at least 110 m long.
- `bridge-check` adds the big kinds and pieces (`--stress` also draws random named bridges / pieces / `at` / lift states) and
  **assembles** Bay and Narrows: the pylon piece + deck units (≤ 240 m) + an approach unit each side, in one frame. Every stay
  / hanger foot on the deck of the unit under it (≤ 5 cm), stay tops on the tower faces and hanger tops on the main cable
  (≤ 5 cm), neighbouring units meet without a step (≤ 1 cm), main-span clearance ≥ the named clearance. Tower caissons and
  every unit pier reach the bed; a raised lift span's bearings carry the span 33 m up.
- The preview adds the big bridges assembled from the air, on their sidewalks (under the stay fan, beside the hangers, the
  lift towers down / raised, the causeway, the Greywater main span from the water) and as LOD2 skyline silhouettes.

## 10. Build order (owner approval at each stop)

1. This standard + the to-scale sketch sheet (`node pipeline/atlas/bridge-sketch.mjs` → `channel/atlas/build/bridges/bridge_sketch.svg`). **Stop: owner approval.**
2. Kit primitives (railing, curved cable, walk), the gate, and `bridge_kit` girder / arch / truss (the bridges people cross in the city), with the preview and Kho 3D. **Stop.**
3. Cable-stayed, suspension, lift, viaduct, causeway; the named identities; far LOD. **Stop.**
4. Engine:
   - placement and alignment;
   - `walk` → `surfaceAt`;
   - colliders and camera blockers;
   - the director's `ground: "follow"` (figures follow a deck's grade and stairs);
   - the shared cross-section with `city-streets.js` (streets session, 2026-12-10: road width = w − 2·walk — lane 6 / local 7 / drive 12 / arterial 13 / freeway 34; sidewalk 0.13 over the road, kerb top +0.16; their proposal: city-streets takes a list of bridge stretches (road id + t range, or the deck polygon) and draws only the road surface and markings there, at the bridge's `surfaceAt`, leaving out sidewalk, kerb, gutter, drains, lamps and signs);
   - lamps on bridges.
   
   Then the city-view sheets and the `_h3_bridge_test` episode.
5. Docs, roadmap, memory.

## 11. Pieces of a big bridge (model API for the engine, step 3)

A big bridge is too long for one model (budgets, LOD distance), so it is built from pieces that share ONE global frame:
x along the bridge with 0 = the centre of the main span, one deck profile `Yg(x)` (crest over the main span, ≤ 4 % grades).

| Param | Meaning |
|---|---|
| `named` | `bay` · `narrows` · `east_channel` · `causeway` · `greywater` · `ironvale` — the identity (`NAMED` export: kind, road, main span, clearance, water depth, forced looks, title, length); overrides kind / road / clear / depth |
| `piece` | `deck` (a deck unit, `w` ≤ 300 m, centred at `at`) · `pylon` (the towers + stays, or towers + main cables + hangers + anchorages on their islands; `w` = the whole system, `systemLength(kind, M)`) · `approach` (an approach viaduct unit; a causeway's approach stays causeway) |
| `at` | the unit's centre on the global x (deck / approach units) |
| `main` | main span M of an unnamed cable-stayed / suspension system |
| `state` | lift span `down` / `raised` (raised = +33 m; its walks are `span_road` / `span_walk_l` / `span_walk_r`) |
| `ground` | `water` / `land` (an unnamed viaduct over land: footings, no water) |

Exports for the engine: `NAMED`, `systemLength(kind, M)`, `resolve(p)` (the effective kind / piece / water line), `MIN_CLEAR`,
`SIDE`, `EXT`, `LIFT`. The engine places the pylon piece once at x = 0 and deck units at their `at` along the line; walk
surfaces of neighbouring units meet flush. Stays meet the deck at 10 + 12 j m from each tower; hanger pairs every 18 m.

## 12. In the engine (step 4, 2026-12-10)

`channel/h3/engine/city-bridge-kit.js` turns the city's crossings into `bridge_kit` placements. `city-ground.js` calls it when the City Kit has the model (`createGround({ bridgeKit: { mod, buildModel } })`, passed by `city.js`); without it, everything stays as before.

- **Named atlas bridges** are placed first, in pieces along the atlas line (`placeNamed`). A cable or suspension bridge gets a pylon plus 240 m deck units; the others get their main piece. Approach units run out to the wet ends. Where an end is in reach, graded viaduct units (`deck` / `grade`, ≤ 6 %) and a `ramp` bring it down to the land. The named profile `nb.yAt` then reads the model's road, so a city road running onto the bridge meets it flush.
- **City crossings** (`claimRun`) up to 400 m become one piece: girder ≤ 40 m, arch/truss ≤ 200 m, truss ≤ 400 m. A ramp at each end takes the road down to the land when the deck is 1–10 m above it.
  - The axis is the chord between two points on the road line just past the structure's ends, so a road that bends over the water (Dam Road, 16 m) still meets the bridge on its own line.
  - Roads that stop in the water (a quay dead end) and longer crossings keep the old deck and `city-bridges.js` structure.
- **Surfaces:** `surfaceAt` reads the bridge's walks first: road, sidewalk (+0.13), stairs, ramps. `surfaceUnder(x, z)` ignores them and gives the land or quay under a bridge. A kit deck has no city slab, parapet or kerb step (`walkUp` returns 0).
- **Tiles:** each piece is its own tile covering its whole length, so a 400 m bridge never hides or drops LOD with the 150 m cell at its centre. Its colliders (railings, piers, towers, lamps) replace the bbox collider. Pieces more than 3 km out get no colliders.
- **Streets:** `buildStreets({ …, bridges: stretches })`, with each stretch `{ road, from, to, line, t0, t1, half, surfaceAt, named? }`. Inside a stretch the streets draw only the road and markings, along `line`, `half` wide (the bridge's own kerb-to-kerb width). The shape was sent to the streets session.
- **Lane markings:** `bridge_kit` takes `marks: true` and paints its own lines in the `line` slot, 12–24 mm over the asphalt.
  - By road: lane = edges; local = edges + dashed centre; drive / arterial = edges + double centre + one dashed lane line each way; freeway = edges + median edges + two dashed lane lines each way.
  - Dashes are 3 m every 9 m, at LOD0 only. LOD1 keeps the two edge lines on coarse stations, except a freeway through truss, which is already at its LOD1 cap.
  - `KB.finishMarks()` (called before `buildStreets`) sets `marks` on every piece that no street stretch lies on. The streets paint the rest, so there is never a second layer.
- **Director:** `ground: "follow"` (on `world.city`, the scene or one actor) lifts the feet onto `surfaceAt` every frame. `"under"` uses `surfaceUnder`, for a figure below the span. Both are deterministic, and the default (none) keeps the flat stage floor.
  - Kit cameras get the subject's floor (`y` in the body sample) and frame from it, so sizes, `angle` and `height` keep their meaning on a deck.
  - `cam-gate` does the same and skips `[CITY_STAGE]` for grounded actors.
- **Light:** a directional light may set `normalBias` (opt-in).
- **Test:** `episodes/_h3_bridge_test` has two walkers on the Dam Road truss sidewalk and a watcher on the quay under it. The city-view sheet gains the rows "On <bridge>" and "Under <bridge>".
