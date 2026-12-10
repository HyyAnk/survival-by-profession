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
| plaza | `what: plaza` | the biggest free rectangle gets one of six compositions — **axial** (fountain on a ring of paving, four lawn parterres with hedges, tree rows), **forecourt** (statue / monument / clock on rings, ring planters with trees, flagpoles), **market** (rows of stalls, café tables under a tree grid, a kiosk), **bosque** (one-species tree grid on gravel, a basin), **garden** (lawn blocks between walks, beds, a pergola), **water** (a long basin, tree rows, benches) — then smaller **rooms** fill the rest (tree grid, seating ring, kiosk + café, seat steps, lawn), trees along the edges, green bits last |
| park | `ground: park`, park / pocket_park | a hedge or wall on the street front with a gap, a loop walk with spokes to the fronts; **pond / meadow / woodland / rooms / pleasure** (small lots: pocket / grove / lawns); pocket_park models as rooms, tree clumps, benches and lamps on the loop |
| houses | `what: houses`, residential yard lots | parcels along every front (suburb / garden_city / tight widths and setbacks); each: a house (wide / deep / tall / modern flat, 45 % a lower back wing), a drive with a car 55 %, a walk to the door, a front hedge or wall, a shed, a back yard (patio, rare pool, bed, trees); block middles become allotments / orchard / grove / green |
| inner | other built lots (downtown, commercial, dense housing) | the stand-in's street fronts stay; the empty middle gets, by lot kind, a tower on a paved ring (offices), rear wings round a courtyard (housing), parking_lot models, service yards, a workshop shed; narrow strips get a row of parked cars, a tree strip or a bin yard |

## Ground patches (`ground_kit`) and layering

Lot ground is drawn as `ground_kit` patches (paving with patterns, gravel, lawn with kerb, bed, hedge, path, wall, basin). A patch
over 30 m is laid as tiles with one seed, so a pattern runs on. Heights never meet: paving / gravel 0.04, pattern strips 0.04–0.065
(crossing directions 12 mm apart), path 0.06, lawn 0.12, bed 0.32, basin water 0.33; a patch laid over a paving field gets
`lift: 0.05`. Never a path on a lawn (the lawn top hides it). Trees on lawns and gravel get `scale` (no pavement pit).

## Streets

Every footprint is tested against the baked street plan (`layout.streets`, the loader's own rule: ≥ 3 one-metre samples or > 3 % on
a carriageway). W5 never places a building, model or patch on a carriageway, and drops the stand-in's own fronts that a plan road runs
through (`blocks.stats.offStreetDropped`). Landmark lots are not W5's: one Old Harbor landmark still sits on a road (the loader cuts it).

## Models W5 uses or claims

`ground_kit` (prop, gate OK), `plaza_kit` (prop: fountain, statue, monument, clock, kiosk, stall, pergola, flagpoles, planter_ring,
seat_steps; gate OK), `detached_house` (building, made by an agent per MODEL_BRIEF; until approved houses are `@house` massing),
`park_kit` / `yard_kit` (wanted, pri 2, not built yet). Existing: street_kit pieces, pocket_park, parking_lot.

## Report

`<layout>_w5.json → blocks = { version, from, stats }`; the CLI prints programs, compositions and four checks: lots under 35 % covered,
overlapping footprints, footprints off their lot, footprints on a carriageway.

## Open

- Roof colours of `@house` massing come from the loader (one `roof_pitch`); real variety waits for `detached_house`.
- ALD_river and KES_narrows after the owner approves the Bellhaven look; then the generator runs where the stand-in runs.
- Pedestrian streets of the street plan (wide paved areas with no lot) are the streets session's to dress.
