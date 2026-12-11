# World W5 — the block generator (fills lots so nothing is bare)

Opened 2026-12-10 by the owner for its own session (roadmap row W5). The street-plan stand-in (`pipeline/atlas/city-layout.mjs`)
puts buildings along the street fronts and leaves the rest of a lot empty: Bellhaven downtown had 42 of 141 lots under 15 % built,
bare plazas, office lots built only at the front, and 37 ha of bare house lots in Old Harbor. W5 is a **post-pass** over a stand-in
layout: it reads `<layout>.json`, fills every lot by its program and writes `<layout>_w5.json` beside it. The stand-in, the W6 ground
and the W7 loader are not touched (`city-ground.js`, `city-bridges.js`, `city-streets.js`, `city.js`, `city-layout.mjs` stay theirs).

```
node pipeline/atlas/blocks.mjs BEL_downtown            → channel/atlas/build/layout/BEL_downtown_w5.json + report
node pipeline/atlas/blocks.mjs BEL_oldharbor --lots BEL-N06-1144,BEL-N06-1145   (only these lots)
node pipeline/atlas/blocks.mjs BEL_downtown --check    (report only, no write)
node pipeline/atlas/city-view.mjs BEL_downtown_w5      → channel/atlas/build/city/BEL_downtown_w5.png (look at it with h2-look)
```

## Programs

Each lot gets one program from its `what` / `ground` / `zone`; the core program of a city is never changed (landmark lots are left
as they are). Every lot is seeded by `hash32(city:lot:w5)`: the same input gives the same output. **Variety rule:** a lot never takes
the composition its neighbours (a lot corner within 40 m, across the street included) already has, so no two neighbouring plazas / parks / house lots look alike.

| program | lots | what it draws |
|---|---|---|
| plaza | `what: plaza` | the biggest free rectangle gets one of six compositions — **axial** (fountain on a ring of paving, four lawn parterres with hedges, tree rows), **forecourt** (statue / monument / clock on rings, ring planters with trees, flagpoles), **market** (rows of stalls, café tables in the shade of a loose stand of trees, a kiosk), **bosque** (a loose wood on gravel — never a grid —, a basin), **garden** (lawn blocks between walks, beds, a pergola), **water** (a long basin, tree rows, benches) — then smaller **rooms** fill the rest (tree grid, seating ring, kiosk + café, seat steps, lawn), trees along the edges, green bits last |
| park | `ground: park`, park / pocket_park | owner 2026-12-10: every park has lawns, trees, a pond and walks. A hedge or wall on the street front with a gap, a loop walk with spokes to the fronts, a natural `park_kit` pond (big and central for **pond**, smaller off-centre for **meadow / rooms / pleasure / woodland**; plain, long with a jetty, island, or footbridge) with open lawn round it; rooms: playground, gazebo, picnic tables, pocket_park models (no two alike); grass knolls; tree clumps of three kinds per park with open lawn between; benches and lamps on the loop. Small lots: pocket / grove / lawns, often a playground |
| houses | `what: houses`, residential yard lots | parcels along every front (suburb / garden_city / tight widths and setbacks); each: a `detached_house` (a shallow parcel gets a 3 m front garden so the model fits; `@house` massing only as a last resort), a drive with a car 55 %, a walk to the door, a front hedge or wall, a small shed 25 %, a back yard (patio, rare pool, bed, trees). A deep block (≥ 85 m behind its longest front) first gets a **close**: a 5.5 m lane in from that front, a turning circle at its end, a row of houses on each side facing it. What is left in the middle becomes allotments (one field per lot) / orchard / grove / green; a green over 700 m² is a neighbourhood green (a walk across, a playground, picnic site or gazebo, tree clumps) |
| inner | other built lots (downtown, commercial, dense housing, industrial, port) | the stand-in's street fronts stay; the empty middle gets, by lot kind, a tower on a paved ring (offices), rear wings round a courtyard (housing), warehouse/loading yards with `yard_kit` loading bays, pallets, dumpsters and chain-link fences (industrial/port/shops), `parking_lot` models, service yards, a workshop shed; narrow strips get a row of parked cars, a tree strip or a bin yard |
| outside (`blocks/outside.mjs`) | land outside lots: piers, riverbanks, waterfront aprons, pedestrian corridors, open non-lot land | finger piers get lamps, benches, planters or pallets/crates (central lane clear); riverbanks & quays get waterfront benches, lamps and promenade tree lines; wide non-lot urban corridors ("phố đi bộ") get patterned paving, kiosks + café terraces, pergolas, flower beds, benches and tree rows; large open banks/harbour edges (where flat enough) get lawns, winding paths, `park_kit` features and `looseGrove`/tree clumps (`--no-outside` to skip) |

## Ground patches (`ground_kit`) and layering

Lot ground is drawn as `ground_kit` patches (paving with patterns, gravel, lawn with kerb, bed, hedge, path, wall, basin). A patch
over 30 m is laid as tiles with one seed, so a pattern runs on. Heights never meet: paving / gravel 0.04, pattern strips 0.04–0.065
(crossing directions 12 mm apart), path 0.06, lawn 0.12, bed 0.32, basin water 0.33; a patch laid over a paving field gets
`lift: 0.05` (a path across a lawn rides `lift: 0.13`). Tiles of one big lawn carry `open` (the sides with no kerb), so the grass
joins without kerb lines inside it. Trees on lawns and gravel get `scale` (no pavement pit). A tree goes only where its whole
canopy (≈ 2.2 m round the trunk) is clear of anything taken: no canopy over a playground, gazebo, shed or path.

**Trees never look copied or planted on a grid (owner 2026-12-10).** Every tree gets its own seed; a lot keeps to 2–3 species
(`ctx.treeKinds`, from street_kit `TREES` of the city) and each tree takes one of the SEVEN forms of its species (street_kit
`form` 0–6: broadleaf dome · oval · spreading two-lobe · multi-stem · windswept · cloud tiers · young; conifer cone · spire ·
squat · pine · ragged · column · young; palm straight · curved · tall · stout · twin · drooping · young) plus its own size and
lean. Stands of trees use `looseGrove` (dart throwing with a varying gap, denser patches and clearings); rows along a walk
(`rowTrees`, edge trees, orchards) are one species but a little off line, with uneven spacing and now and then a gap. Café tables are never a field on a grid either: a café room is a kiosk
with a small terrace (2–8 single tables or pairs, `street_kit` `cafe_set` `tables`, squared to the kiosk with a little slack, planters
at its corners); the rest of the room stays free for the next room.

## Streets

Every footprint is tested against the baked street plan (`layout.streets`, the loader's own rule: ≥ 3 one-metre samples or > 3 % on
a carriageway). W5 never places a building, model or patch on a carriageway, and drops the stand-in's own fronts that a plan road runs
through (`blocks.stats.offStreetDropped`). Landmark lots are not W5's: one Old Harbor landmark still sits on a road (the loader cuts it).

## Models W5 uses or claims

`ground_kit` (prop, gate OK), `plaza_kit` (prop: fountain, statue, monument, clock, kiosk, stall, pergola, flagpoles, planter_ring,
seat_steps; gate OK), `park_kit` (prop: pond with reeds / rocks / lily pads in four variants, playground, gazebo, knoll, picnic; gate OK),
`detached_house` (building, 11 styles, made by an agent per MODEL_BRIEF, status review; `@house` massing only where it does not fit),
`yard_kit` (prop: fences — picket / panel / chain-link / hedge — shed, carport, patio, pool, dumpster, pallets, loading_bay; gate OK, status review). Existing: street_kit pieces, pocket_park, parking_lot.

## Report

`<layout>_w5.json → blocks = { version, from, stats }`; the CLI prints programs, compositions, outside stats (`outside`) and four checks: lots under 35 % covered,
overlapping footprints, footprints off their lot, footprints on a carriageway.

## Open

- Done 2026-12-11 (v2): all 6 cities covered — `BEL_downtown`, `BEL_oldharbor`, `ALD_river`, `KES_narrows`, `IRV_downtown`, `IRV_station`, `SLT_downtown`, `SLT_harbor`, `THW_downtown` (with `yard_kit`, `industrial`/`port` inner programs, and `blocks/outside.mjs` dressing piers, riverbanks, pedestrian corridors, and open non-lot land).
- Downtown towers are still one stacked-box massing shape in a few colours (the loader's massing); real tower models (`office_tower` / `residential_tower` / `warehouse_shed` / `apartment_block`) are a kit job.

## Industrial, Port & Yard Blocks (W5 + W3 expansion, 2026-12-11 — see [`docs/tunnels-and-chains.md`](tunnels-and-chains.md))

- **`pipeline/atlas/blocks/industrial.mjs`** handles `industrial` and `port` zones (`warehouse`, `factory_shed`, `truck_yard`, `workshop`, `container_yard`, `vacant_lot`), placing `warehouse_shed`, shipping container stacks (`@crate`), loading bays, pallets, dumpsters, chain-link fences, paving/gravel yards, and utility vehicles.
- **New City Kit models (`status: 'review'`)**: `yard_kit`, `apartment_block`, `warehouse_shed`, `parking_garage`, `metro_station_entrance` — integrated across `city-layout.mjs`, `blocks/houses.mjs`, `blocks/inner.mjs`, and `blocks/industrial.mjs`.
