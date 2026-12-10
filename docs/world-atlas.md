# World Atlas — one fixed region for every H3 episode (v2 approved 2026-12-09)

Status: **v2 approved by the owner 2026-12-09 and frozen** in `channel/atlas/versions/v2/` (atlas.json, lots.json, street plans +
generated streets, maps). v2 = v1 + a real street network per city (section "Street plans (v2)"). v1 stays in `versions/v1/`.
Every later change = a new version.
H2 episodes are not affected (H2 paints one plate per place); the atlas is for H3, where city assets are reused.

**Several agents build the world: start at `docs/world-roadmap.md`** (phases, ownership, claiming).

## Why

Every story happens somewhere in one fictional region, the **Greywater Region** (160 × 120 km). Its geography never
changes (the channel has one world, W01 zombies, since 2026-12-10); only the disaster changes. A place built in 3D once is reused by every later
episode that goes there; a new story place is fitted into land kept for it, never squeezed in at random.

## Files

| File | What | Edited by |
|---|---|---|
| `channel/atlas/atlas.json` | the plan: terrain, 6 cities (districts, zones, transit), landmarks, reserves, roads, rail, bridges/tunnels, POIs, trips, core program, fillers, types, venue map | hand (Claude, with owner approval) |
| `channel/atlas/venues.json` | read-only snapshot of the Drive 00_Content_Tracker → Venues tab (V001–V109 + the stories that used each) | refreshed from Drive |
| `channel/atlas/usage.json` | which episode used which lot / landmark, and how (`none` · `background` · `featured`) | episode builds |
| `channel/atlas/streets/<CITY>.json` | the street plan of one city: urban footprint (`domain`), per-district street pattern, outer neighbourhoods, planned roads/rail, piers, lot sizes | hand (Claude / city agents, owner approval) |
| `channel/atlas/build/streets/<CITY>.json` | generated: every street (class, name, polyline), every lot, neighbourhoods, metrics; cached by an input hash | `streets-city` (run by `atlas-build`) |
| `channel/atlas/build/lots.json` | generated: every lot (filler, landmark, reserve) with id, polygon, size class, filler kind, exposure | `atlas-build` |
| `channel/atlas/build/maps/*.png` | generated: world map + one sheet per city + `<CITY>_streets_{city,core,street}.png` (whole city, district zoom, street zoom) | `atlas-build` |
| `channel/atlas/ATLAS_BIBLE.md` | generated: script bible — travel times, roads, cities, landmarks with jobs, core program, venue → site | `atlas-build` |
| `channel/atlas/versions/vN/` | frozen copies of an approved version | `atlas-build` |

Commands:

```
node pipeline/atlas/atlas-build.mjs [--no-png]          # validate + streets (changed cities only, in parallel) + lots + maps + bible
node pipeline/atlas/streets-city.mjs <CITY> --plan=<file> --tag=_x   # try another street plan → build/trial/ (atlas untouched)
node pipeline/atlas/atlas-fit.mjs <type> [--city BEL] [--near <lot | landmark | city | x,y>] [--top 6]
```

## The region (v1)

Six linked cities around Bellhaven Bay and the Greywater river:

| City | Role | Links |
|---|---|---|
| **Aldercrest** (ALD) | mountain city: dam, observatory, ski slopes, castle | Route 1 to Ironvale, the forest road to Saltmere, Corrin Pass north out of the region |
| **Ironvale** (IRV) | mining & industry: open pit, colliery, steelworks, prison, reserve airfield on the Highmoor plateau | Route 1, Bay Expressway, Route 20/21 through the forest to Thornwood |
| **Saltmere** (SLT) | port at the river mouth: container terminal, cruise terminal, casino, theme park | Bay Bridge to Bellhaven, Shore Road to Kestrel |
| **Bellhaven** (BEL) | peninsula metropolis: international airport, stadium, 3 metro lines, towers | bridges only: Bay Bridge → Saltmere, Narrows Bridge + Causeway + Red Line tunnel → Kestrel, East Channel lift bridge → Thornwood |
| **Kestrel** (KES) | north-shore energy & logistics: oil terminal, fuel tank farm, freight rail terminal, ballpark, wildlife refuge | Narrows / Causeway, Bay Expressway, Bayshore Road |
| **Thornwood** (THW) | east-shore forest & sea cliffs: timber port, paper mill, national park, nuclear station, launch complex, ferries to Pelican Key and Gull Rock | East Channel Bridge, Bayshore Road, Route 21 |

Travel times are in the bible (`## Travel`); script agents use them for "how many days to walk to X".

## Lot model

- Each district has a **zone** (downtown, commercial, residential_dense, residential, industrial, port) and a rotated
  **grid**; `atlas-build` cuts it into lots, keeping lots out of water, off roads / rail / rivers (with buffers) and off
  footprints. Lot ids are `CITY-DISTRICT-nnn` (`BEL-FIN-042`).
- Size classes by area: **S** ≤ 0.04 km², **M** ≤ 0.25, **L** ≤ 1.0, **XL** larger.
- A lot is one of:
  - **landmark** — a named place (authored in `atlas.json`, or placed automatically by the core program);
  - **reserve** — land kept empty for the future, with `caps` (what fits: `flat_large`, `industrial`, `waterfront`…), drawn hatched, holding a temporary filler (park, parking, field);
  - **filler** — generated generic building (house row, apartment block, office, warehouse, park, parking…), picked by seed. Some filler kinds are **swap-friendly** (parking, park, empty lot, low warehouse): those are the first to be replaced.
- Fillers keep the map full from day one: a street never looks empty, and every filler can later become a real building.

## Core program — what every city has (owner list, 2026-12-09)

`atlas.json → core_program.sites`, counts are minimums per city. Authored landmarks of the same type count first; the build
places the rest automatically (named, e.g. "Fort Redwater", "St. Luke's Hospital", "Northmarsh High School"):

- City hall & courthouse · Police HQ + 3 precincts · Fire HQ + 3 stations · 2 ambulance stations · emergency operations centre ·
  National Guard armory · **jail / detention centre (1 per city)**
- **2 military bases** (outside the city edge) · **2 hospitals** · cemetery
- Central railway station · bus depot · airport (size varies by city)
- **2 shopping malls** with cinema · **2 high schools** · university · library · museum · cathedral · stadium or arena · central park
- Water treatment · power plant / substation · wastewater plant · landfill · radio & TV station · salvage yard · trailer park

`place: "lot"` turns a filler lot into the landmark (spread across the city, or near the centre); `place: "edge"` finds open
land just outside the districts (military bases, airport, cemetery, utilities, trailer park).

**Small and medium businesses** (`core_program.services.per_500k`): many in every city, scaled by population (Bellhaven ≈ 3.7×):
restaurants, cafés, bars, banks, hotels, motels, garages, car dealers, gas stations, supermarkets, hardware and gun stores,
pharmacies, clinics, dentists, vets, gyms, parish churches, barbershops, bakeries, parking garages, water towers, building sites.
They are filler lots with a named main use — swappable until an episode features one.

Not in the program (optional, per story): primary schools / kindergartens (content limit: no children in danger — background
only), psychiatric hospital, zoo, casino, coast guard.

## Exposure and locking (canon)

`usage.json`:

```json
{ "episodes": { "H3-E001": { "lots": { "BEL-FIN-042": "featured", "BEL-FIN-043": "background" } } } }
```

- `featured` = the place appeared as itself (a scene happened there): it is **canon** — never moved, renamed, swapped or
  reshaped. Drawn with a black outline on the city sheet.
- `background` = seen behind something; it may still be swapped for a building of similar size and look.
- `none` = never shown; free.
- The build stops when a used lot disappears (a district edit renumbered it). Edit districts only by adding new districts or
  reserves, never by moving the edge of a district that has used lots.
- An **auto-placed** core site or named business that becomes `featured` is promoted to an authored landmark in `atlas.json`
  (copy its id, name and position), so a later change to the automatic placement can never move it.

## Expanding the world (a story needs a new place)

1. The script names a new place (a private airstrip, a new hotel…). Run `atlas-fit <type> [--city] [--near]`.
2. It answers in this order of preference:
   1. **attach** — an existing landmark that can host it (`hosts`: the stadium hotel, the airport hangar);
   2. **reserve** — reserve land whose `caps` and size fit;
   3. **swap** — a filler lot of the right zone and size that no episode featured (swap-friendly first);
   4. **countryside** — open land of the right terrain near a road, clear of cities and mountains.
3. Add the chosen place to `atlas.json` as a landmark (shrink or remove the reserve it took), add a `changelog` line, rebuild.
4. Requirements per type live in `atlas.json → types` (`attach`, `reserve_caps`, `sizes`, `zones`, `wild`). A new type gets
   a line there first.

## Street plans (v2)

Roads first, then the plan (owner 2026-12-09): each city grows a street network from statistics of real cities, not copies of real
maps, then cuts blocks and lots and places the core program on them.

- **Generator** `pipeline/atlas/streets.mjs`: a tensor field per district (`grid` at an angle · `radial` from a hub · `rings` round a
  centre, fading to the grid beyond `radius`), bent by the coast, rivers, lakes and planned roads, plus value noise (`noise`) and a
  short-scale `wiggle`; arterials traced first (spacing `art`), then locals (`along` × `across`), locals end in a T after `run` km,
  `deadends` = cul-de-sac share; district seams become boundary avenues; river banks get embankment roads; big landmarks/reserves
  (≥ `obstacle_min_km`) are obstacles with a ring lane. Planar graph → blocks (inset by half the road width) → lots (`lot_max_km2`
  per zone, street frontage). Land inside the footprint but outside the districts is split into named outer neighbourhoods, each
  with its own street character.
- **City step** `pipeline/atlas/streets-city.mjs`: lots, parks (`parks_every_km`), piers, small landmarks take a lot, the core
  program + services (sites ≥ `core_gap_km` 1.4 apart; a site needing a bigger lot takes a whole block), arterial names (planned
  road names kept), metrics, three map sheets.
- **Metrics** (printed per district, OSMnx-style): intersections/km², segment length, dead-end / 3-way / 4-way share, orientation
  entropy H (Chicago ≈ 2.47 grid, Rome ≈ 3.55 organic, max 3.58) and grid order φ. Targets: grids φ ≥ 0.8, organic old cores
  H ≥ 3.1, suburbs 15–30 % dead ends.
- **A plan per city**: format and tuning guide `pipeline/atlas/STREETS_BRIEF.md` (the brief the six city agents used). Peninsula
  cities name a `land_over_sea` polygon as `domain`; mainland cities draw `domain: { poly }` (water inside is masked).
- `atlas-build` writes the edge sites (military, airport, cemetery…) to `build/streets/edge_sites.json` so streets go round them,
  runs `streets-city` for every city whose inputs (generator code, atlas.json, plan, edge sites) changed, and takes all city lots
  from it. Lot ids: `<CITY>-<district or N##>-<nnnn>`; a landmark that took a lot keeps its atlas id. A changed plan in a frozen
  version stops the build like a changed atlas.json.

## Versions

- `version` + `status` at the top of `atlas.json`. While `status` contains "draft" nothing is frozen.
- When the owner approves a version, set `status` (e.g. `"approved 2026-12-xx"`); the next build copies it to
  `versions/vN/`. From then on any change to `atlas.json` stops the build until `version` is bumped and a `changelog` line
  explains it. The build also compares every generated lot with the frozen `lots.json`: a code change to atlas-build that
  would move, rename or re-kind a lot stops the build the same way. Episodes record the atlas version they were built on.

## Script stage

- The script agent reads `ATLAS_BIBLE.md` (cities, districts, landmarks with the jobs they serve, travel days, exits) and names
  places by their atlas names. A place not in the atlas is marked as new, so `atlas-fit` runs before planning.
- Door-to-door trips: `node pipeline/atlas/atlas-route.mjs <from> <to> [--via id]` (shortest road path over the regional roads + every
  city street; km, car / bicycle / foot time, the main roads passed). A locked H3 script writes its `building_map` sites to
  `usage.json` as `featured` (ingest → `pipeline/lib/atlas-sites.mjs writeUsage`).
- The Content Tracker venues are mapped in `venue_sites` (all 109); a venue used again goes back to the same site. **A new tracker venue
  (V110…) is placed on the atlas first** (owner 2026-12-10): `atlas-fit <type>` → `venue_sites` in `atlas.json` (new atlas version) → then the
  Venues row with its `Atlas site`. The bible's venue table lists H2 use as history only: every venue is Free again for H3.
- Past H2 episodes are **not** canon in the atlas (owner 2026-12-10: "có"): their places were painted plates, nothing of them is
  on the map, and only H3 episodes write to `usage.json`. An H3 story never has to match an H2 story's places or events.

## Build order for 3D

How a model is made, checked and shared between agents: `docs/world-atlas-models.md` (City Kit).

1. Kit of parts per zone (road pieces, sidewalks, the filler buildings by zone and size class), so a whole city can be shown
   from fillers alone.
2. The megastructures that most stories pass through: Bellhaven downtown + Bay Bridge, the airport, the stadium, the hospitals.
3. Everything else only when an episode needs it (built once, then reused).

## Open decisions for the owner

- ~~Past H2 episodes~~ → **legacy, not canon** (owner 2026-12-10).
- ~~Which city the first H3 episode uses~~ → **Bellhaven** (owner 2026-12-09); 3D work starts with its downtown.
