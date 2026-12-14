# H3 World Disaster Layer — Post-Apocalypse City Spec (`W01` & Future Worlds)

**Current implementation** · See V2 D1–D9 in section 2 for W01 playback, regional timing, traffic incidents, building fires, street damage, the disaster skyline, background inhabitants, long-term weathering and view-dependent detail. The original V1 draft and roadmap (2026-12-10) remain as design history. V2 takes precedence.

> **Core rule:** Never bake disaster destruction into the base World Atlas (`channel/atlas/atlas.json`, frozen `versions/`, W5 `blocks.mjs`, or W6 `city-ground.js` / `city-streets.js`). The base city stays intact for Day 0, `[MEMORY]` flashbacks, and every later episode (the channel has one world, W01 zombies, since 2026-12-10). Disaster state is an **opt-in deterministic layer** applied at H3 load/build time from `world.city.disaster`.

---

## 1. Design Principles (5 Visual Layers)

A believable zombie-apocalypse city requires more than scattered trash or a few crashed cars. Even in our stylized toon look (`style.json` + `city-paint.js`), the city must transform across **five coordinated layers**:

1. **Atmospheric & Surface Decay:** Desaturated/yellowed grass, grime and cracks on asphalt/sidewalks, tyre skid marks and circular scorch stains on roads, weeds sprouting through kerb joints (`tufts`), and full/partial electrical blackout (`sky.js` / `city.js` glow suppression).
2. **Architectural Damage:** Shopfronts with missing/jagged glass, boarded-up doors (`barricaded`), torn awnings, crooked hanging signs, triangular `soot` scorch plumes climbing upper storeys, and occasional partial upper-corner collapses.
3. **Contextual Macro Clusters (Environmental Storytelling):**
   - *Evacuation Pile-ups* on arterials, bridge approaches, and outside hospitals (multi-car cross-lane crashes, open doors/trunks, spilled luggage, ambulances with open rear doors/stretchers).
   - *Overrun Checkpoints* at major intersections and police/military perimeters (displaced `jersey` barriers, torn sandbags, wrecked/burnt police/military vehicles, collapsed tarps, fallen floodlights).
   - *Looted Commercial Fronts* (shattered glass spills, pried roller shutters, tipped shopping carts, toppled shelves, café furniture thrown onto the road).
4. **Stylized Dead & Skeletons (Strict No-Gore Channel Rule):** Per `channel/style/style.json` and `docs/item-models.md` §6 (**no blood, no gore, no exposed organs/wounds**). Use clean stylized cartoon figures in torn clothing (`Day 1–10`) and clean white-grey cartoon skeletons in torn fabric (`Day 15–60+`) placed in storytelling poses (slumped against walls/tyres, reaching toward open car doors, fallen behind barricades).
5. **Deterministic Ambient Life:** Distant rising smoke plumes from burned buildings, wind-blown paper/ash `motes` skimming roads, dying emergency vehicle light pulses, and occasional snapped-cable spark bursts — all pure functions of timeline `t` so HyperFrames multi-worker seeking stays exact.

---

## 2. Episode Schema (`world.json → city.disaster`)

Opt-in inside `world.city` (absent = intact Day-0 city):

```jsonc
"city": {
  "layout": "BEL_downtown",
  "origin": [-19.2, -34.5],
  "clear": [[4.83, 1.93, 12]],
  "disaster": {
    "world": "W01",          // "W01" (zombies) — the only world (owner 2026-12-10)
    "day": 25,               // day 1 starts at outbreak hour zero
    "hour": 6.5,             // optional time within a story day, 06:30 here
    "seed": 7,               // stable across episodes and independent of set dressing
    "blackout": true,        // explicit override. Omit for progressive power loss
    "density": {             // optional 0..1 multipliers (default 1.0)
      "traffic": 1.0,        // evacuation pile-ups & abandoned/wrecked/burnt cars
      "debris": 1.0,         // paper, trash, rubble, broken poles, glass spills
      "damage": 1.0,         // building glass/scorch/collapse rate
      "bodies": 0.8          // slumped corpses / clean skeletons
    },
    "hotspots": [            // optional director-placed clusters (scene metres relative to origin)
      { "kind": "pileup", "at": [18, -12], "dir": 90, "count": 5 },
      { "kind": "checkpoint", "at": [-35, 10], "dir": 0 },
      { "kind": "burn", "at": [42, 28], "smoke": true }
    ],
    "fx": {                  // optional ambient FX (defaults scale with day)
      "smokePlumes": true,
      "windDebris": true,
      "sparks": true,
      "emergencyLights": true
    }
  }
}
```

### V2 D1 | Replaying street history

For a continuous sequence, pin the layout revision, world, seed and density. Keep the same list of story sites and change `day`. Day zero keeps the clean atlas. A later visit can be rendered first, with no save file, worker cache or writes to the atlas.

- `city-disaster-sites.js` and `city-disaster-catalog.js` build the same candidate groups in layout space on each load. Solid footprints are reserved before filtering. The stage origin does not rank automatic sites. A clear circle masks a whole intersecting group without shifting its neighbours. Authored sites still bypass clear circles and respect water and occupied footprints.
- `city-disaster-history.js` selects active groups and members from decay thresholds and building damage, then resolves vehicle condition and remains. Every disaster placement has an `eventId` shared by its group and a unique `memberId`. The numerical `idx` remains a rendering key. The existing decay curve is shared in `city-disaster-clock.js`. Explicit decay overrides still control exposure.
- Each optional `hotspots[].startDay` is a positive integer. Without it, a site is active from the first disaster visit. At equal start times the input order decides priority. The clock for a dated vehicle starts on its incident day. Burn marks, building damage, street objects and the authored smoke source use the same active list. Authored points are relative to the stage origin.
- Replacing the layout, generator version, seed or density can establish a new arrangement. Old per-day random scenes are not migrated. Automatic smoke and beacon slots remain a limited visual selection, not permanent scene objects. Existing surface edits use `surfaceEvents` as before.

Example for an episode revisiting the same block on days 1, 3 and 12

```json
{
  "day": 12,
  "seed": 7,
  "hotspots": [
    { "kind": "pileup", "at": [18, -12], "dir": 90, "count": 5, "startDay": 1 },
    { "kind": "burn", "at": [42, 28], "startDay": 3 }
  ]
}
```

Run `node --test "pipeline/h3/apocalypse-*.test.mjs"` for the history, masks, stage offsets, surface traces and day-zero regressions.

### V2 D2 | Local progression in W01

Day 0 is an intact memory. Day 1 at 00:00 is the outbreak origin. Use `world.city.disaster.hour` in [0, 24) on integer days. For example, `{ "day": 2, "hour": 0 }` is 24 hours after onset. A day-only snapshot samples the last minute of that day. Fractional legacy days keep the elapsed-day interpretation. The scene compiler passes the scene clock and gives the city its own `disasterSeed` (default 7). A room seed no longer changes the street history.

Use `world.html?layout=BEL_downtown_w21&exact=1&day=1&outbreakHour=6&hour=18.5` to inspect the first six hours under 18:30 light. The sky slider changes illumination only. Change the URL and reload to select a new disaster time. The time is sampled once per city load. Seeking an animation does not rebuild the world.

An authored hotspot can specify `"startDay": 1, "startHour": 3.5` to begin at 03:30. The defaults are day 1 and hour 0. Activation, age and priority use the combined time. Scripted hotspots bypass automatic local delays. Existing `surfaceEvents` remain day-based.

| Local hours | Disruption | Physical damage |
| ---: | ---: | ---: |
| 0 | 0 | 0 |
| 3 | 0.09 | 0.035 |
| 6 | 0.24 | 0.10 |
| 12 | 0.42 | 0.21 |
| 24 | 0.60 | 0.37 |
| 48 | 0.73 | 0.50 |
| 72 | 0.80 | 0.59 |
| 168 | 0.92 | 0.73 |
| 288 | 0.97 | 0.85 |
| 720 | 1 | 1 |

The two curves are story controls, not measured fractions of destroyed buildings. `city-disaster-clock.js` interpolates between knots and inverts them to schedule fixed incidents. `city-disaster-regions.js` samples the nearest lot centre for each 150 m cell aligned with the atlas. The cell keeps a seeded onset variation below 1.5 hours. Downtown uses normal speed, hospitals and transport hubs 1.1x, commercial areas 0.96x, industry 0.88x and residential areas 0.76x after a seven-hour delay. Missing zones use a mixed profile. Weathering and plant growth follow calendar time.

- Traffic remains optional. On enabled routes the moving stream thins, slows and avoids occupied spans. The distant traffic pass stops at 12 hours and the detailed stream at 36 hours. Parked cars depart or turn into a specific incident without a gap.
- Individual street grids fail during hours 6 to 72. In the detailed layout, windows, lamps, street spill and traffic signals follow the same local supply. D6 extends regional outages to distant lamps and facades. The explicit `blackout` override keeps priority. Indoor set lighting follows full blackout or the scene override.
- `city-disaster-buildings.js` allows severe damage after three local hours. The same building rank is reused throughout. The effect pools retain their existing caps. A full history is regenerated from the same fixed site catalog for every visit.
- For verification, `city.stats.disaster.buildings` lists counts at levels 1, 2 and 3. `poweredLamps` counts layout lamp sites with power before stage exclusions. `city.stats.trafficCount` counts scheduled vehicles on the selected near route, regardless of the current camera.

Run `node --test "pipeline/h3/apocalypse-*.test.mjs" pipeline/h3/city-night-lod.test.mjs "pipeline/atlas/flight/*.test.mjs"`. The original V1 design sections below describe the initial art targets. The V2 timing contract above takes precedence.

### V2 D3 | Blocked junctions and failed evacuation sites

Automatic incidents use the same city clock, seed and street history as D2. No new episode fields are required. A snapshot samples one outbreak time per city load. Moving the camera or changing the sunlight does not advance the queue.

- `city-evacuation.js` ranks intersections with at least three arms and a major approach at least 4.6 m wide on each side of the centre line. It favours public lots with a corner within 48 m, including plazas, parks, clinics and transit sites. Sites are at least 125 m apart. A lot can host one assembly area.
- A bus or truck blocks the intersection. Following vehicles arrive in one or two staggered files, with secondary crashes and belongings along the road. The initial impact starts 0.25–9.25 local hours after onset, or 1.3–4.8 hours on an evacuation approach. The D2 clock scales arrival delays and each vehicle ages from its own arrival. A nearby usable lot can receive service vans, collapsed shelters, barriers and discarded luggage. A blocked lot can leave just the road incident.
- `city-incident-space.js` checks oriented footprints against nearby fixed obstacles and reserved incident members. Nine samples per footprint test road or lot membership, water and deck coverage. The check runs during placement. It approximates model bounds and does not simulate vehicle physics. A stage clear circle masks the entire automatic group, including future members. The original authored hotspot format and start time remain available.
- Up to `floor(176 × density.traffic)` junction vehicles share the existing 260 automatic road-incident slots. Parked replacements, checkpoints and authored vehicles have separate budgets. Set traffic density to zero to omit automatic junction groups. Debris and figures use their own density controls. Rebuilding an old episode with D3 can change its automatic dressing, so pin the generator revision for matched shots.
- `city.stats.disaster.junctions` counts active major intersections, `queued` counts vehicles waiting behind the impact and `assembly` counts visible assembly members. `evacuations` counts automatic groups with at least one active assembly member plus active authored evacuation groups. `pileups` includes road and evacuation clusters. Individual placements carry an `incidentRole` alongside their event and member IDs.

For the Langwick view, load `world.html?layout=BEL_downtown_w21&exact=1&mode=fly&cam=177,46,-369,137,25,-390&hour=14&day=1&outbreakHour=6&live=0`. Compare hours 3, 6 and 12, then day 12. Run `node --test pipeline/h3/apocalypse-evacuation.test.mjs` for timing, spatial checks, staging, traffic and density limits.

### V2 D4 | Building fires and partial collapse

The V2 stages supersede the original V1 sequence below. D4 uses the existing episode fields. The layout stays intact. Day zero and a zero damage density both leave building geometry unchanged.

- `city-disaster-buildings.js` combines D2 damage with a deterministic set of ignition sites. Sites belong to actual buildings and use the region clock. Industrial and commercial areas have a higher ignition probability than residential areas. A local search checks nearby sites and arrival times. The effect has a finite radius and uses distance between building centres. It is a narrative approximation without wind, street barriers or a physical fire simulation.
- A reached building retains at least level 2. Each fire has its own active interval of 11–33 story hours. Vulnerable structures can reach level 3 later. Scripted burn sites retain the immediate 42 m damage radius, the 22 m structural core after three hours and priority for the first six smoke slots. Scripted smoke can persist after the windows cool. Automatic smoke selects active sites only.
- `city-fire-skin.js` merges burned surfaces by tile and trace layer count. Local facade coordinates, height and a stable building seed drive the burn pattern. Animation time changes the light behind windows. Changing outbreak time requires a scene reload. The pass runs on all three kit levels. D6 adds a separate approximation for distant massing.
- `city-collapse.js` trims upper floors of eligible midrise, office and apartment towers. It builds exposed columns, partial decks and debris from the remaining volume. Models without a suitable upper section keep the kit's own damage. Ground anchors and horizontal collider extents stay in place. Structural damage is a persistent state, without a simulated collapse animation.
- `city.stats.disaster.fireReached` counts placed buildings reached by the fire model. `activeFires` is the subset still burning. `buildings` lists counts for damage levels 1 through 3, including D2 damage. Level 3 is not a count of collapsed roofs.

Run `node --test pipeline/h3/apocalypse-architecture.test.mjs` for fixed history, scripted timing, fire selection, LOD geometry and tile integration. Compare daylight and dusk using `world.html?layout=BEL_downtown&mode=fly&cam=246,172,-247,94,53,-405&hour=14&day=12&outbreakHour=18.5&live=0`.

### V2 D5 | Street damage and abandoned shops

D5 uses the existing W01 clock, seed and episode controls in both the World Viewer and Film. Changing outbreak time rebuilds the scene. No changes to the released Atlas are required.

- `city-street-damage.js` plans replacements after the D3 queues and background vehicles. Lamps, hydrants, bins and café sets use their original street positions. A fallen lamp keeps its foot at the original base. Layouts without mapped lamps or hydrants retain the older roadside generator. A layout has at most 290 mapped replacements and about 1,050 frontage pieces.
- Candidates within 48 m of a planned junction incident receive higher priority and a faster local clock for damage. Fixtures can break from 0.8 local hours and shop spills can start at 1.5 local hours. These are independent local incidents. Storefront glass, shelves and carts need building damage level 1 or higher. Rubble needs level 3. Litter can appear at an intact shop. `density.debris` controls the automatic debris and fixture candidates.
- The incident footprint check reserves space before replay. Water, buildings and occupied spaces can veto a replacement. A scene mask or omitted host suppresses its automatic damage. The original model disappears only when its replacement appears. Night lighting uses the surviving posts.
- `city-surface-damage.js` stamps active vehicles and props into a shared layout-space texture at load time. The asphalt, markings and pavement read the same oil, soot, debris, water and tyre traces. It uses up to about six million RGBA texels before mipmaps. This is a projected visual approximation, including where street decks overlap vertically. Day zero, zero decay, `aging: false` or `traces: false` disable this pass. The cosmetic switches leave the placement history intact.
- `city.stats.disaster` counts mapped replacements in `fallenLamps`, `burstHydrants` and `damagedFurniture`. `lootedShops` counts damaged shop sites with at least one glass spill, shelf or cart, once per site. `poweredLamps` counts surviving layout lamps with power.

Run `node --test pipeline/h3/apocalypse-street-damage.test.mjs pipeline/h3/stage-city.test.mjs`. Compare `world.html?layout=BEL_downtown&mode=fly&cam=152,30,-388,138,26,-402&hour=14&day=12&outbreakHour=18.5&live=0` with day 0 and day 1 at outbreak hour 6.

### V2 D6 | Smoke, ash, outages and aerial views

World Viewer and Film use the same `createCity` and `createCityFx` path. The outbreak clock builds a snapshot. The shot clock moves the smoke and ash within that snapshot. No new episode fields are required.

- `city-disaster-buildings.js` groups active D4 buildings within 60 m around a taller roof, allowing up to 24 detailed sources including the six priority slots for scripted burns. A scripted burn keeps its own location. Automatic smoke respects omitted buildings. Roof height is estimated from storeys and collapse state.
- `city-disaster-sky.js` keeps up to 12 patches of haze in 260 m districts. Their contribution drops to zero 30 story hours after individual fires end. At the horizon, only coarse lots exist. A deterministic approximation uses lot position, type, seed and regional time to leave soot on built lots and select up to 16 columns within 9 km of the layout centre. These distant sites do not change D4 building counts, collisions or Atlas data.
- `city-smoke.js` draws recycled wisps and haze in one instanced batch. Shot time, site coordinates and live wind determine the result directly, including shots beyond 180 seconds. Opacity falls off with distance. `fx.smokePlumes` controls columns and haze. `fx.windDebris` controls windblown paper and ash. Ash fades away from affected areas and at altitude. Disabling debris density also removes these particles.
- Distant facades and streetlights use the D2 150 m supply grid. Within the detailed footprint the local clock wins. Beyond it, the nearest lot in the cell supplies the zone, with mixed use for empty cells. The sign of the distant facade kind stores an outage without changing daylight window geometry. Unpowered lamp heads and their ground pools share zero colour. The moonlit roof edge is independent of grid power. The explicit blackout setting retains priority.
- `city.stats.disaster` exposes `smokeSites`, `distantSmokeSites` and `hazeDistricts` before camera fading and FX switches. `city.far.stats` reports `poweredLamps`, `darkLots` and `burnedLots` where applicable.

Run `node --test pipeline/h3/apocalypse-sky.test.mjs pipeline/h3/stage-city.test.mjs`. Compare `world.html?layout=BEL_downtown&mode=fly&cam=665,365,493,-142,54,-220&hour=14&day=12&outbreakHour=18.5&live=0` at day 0, after 24 hours and on day 12. Use hour 22 to inspect power and compare a shot at 6 s, 481 s and 6 s again.

### V2 D7 | Background zombies and signs of shelter

World Viewer and Film call `await city.preparePopulation()` after `city.prepare()` has collected solid footprints. The D2 regional clock sets the population at load. Shot time controls walking, turning and shadows behind curtains, including reverse seeks. Day zero stays clear.

- `city-population.js` samples sidewalks, wrecks, D3 crash sites and camps, plazas and transit or medical lots. Early arrivals start after 1.5 local hours. Some groups thin out between hours 65 and 260. Up to 640 members can occupy a layout. Each route reserves its full width and length against other routes, prepared colliders and street furniture. Samples must pass ground, water, slope and stage exclusion checks.
- `city-walkers.js` reuses the six street looks and the H3 crowd renderer in layout coordinates. The camera selects instanced rigs, articulated bodies and distant silhouettes, with a 270 m limit. These figures have no scripted targets or interaction events. Film reserves 12 m around the stage origin for scenes with actors or authored crowds. Extend `world.city.clear` for blocking outside that area.
- `city-shelters.js` selects upper windows on intact, included buildings after 12–72 local hours. One instanced batch adds boards, with occasional movement behind a dim curtain independent of grid power. These are visual cues only.
- `world.city.disaster.density.zombies` and `.shelters` each default to 1 and accept 0–1. Zero disables that layer independently of `.bodies` and scripted crowds. When prepared, `city.stats.disaster` reports `zombies`, `zombiesBySite`, `shelters` and `occupiedWindows` across the layout before camera culling.

Run `node --test pipeline/h3/apocalypse-population.test.mjs pipeline/h3/stage-city.test.mjs`. Compare `world.html?layout=BEL_downtown&mode=fly&cam=154,26.1,-361,137,24.9,-365&hour=14&day=12&outbreakHour=18.5&live=0` with day 0 and outbreak hours 6, 24 and 72. Check camera changes and a 6 s → 481 s → 6 s seek. For a sheltered window use `cam=727,25,-296,726,26,-302.18` at 11.8 s on day 12.

### V2 D8 | Long-term weathering and vegetation

World Viewer and Film sample the same W01 snapshot. The base disaster clock still determines incidents and structural damage. Calendar exposure in `city-overgrowth.js` continues through the first year without changing the layout, collisions, evacuation history, fire spread or zombie routes.

- After 14 full days, weathered bodywork and street metal share a vertex-coloured tile batch. `city-patina.js` adds uneven oxidation and retains the original paint. Glass, tyres and lights keep their existing materials. From day 35, run-off and climbing foliage develop on the city shell and cooled D4 facades. Height follows the base of each building. The material excludes active fires and keeps climbers off charred roofs.
- `city-reclamation.js` samples seeded colonies around wrecks, evacuation camps and pavement edges. It checks water, ground slope, existing footprints, D7 walking corridors, paved sets and clear discs. `city-wild-plants.js` batches grass and shrubs by 72 m cell with a maximum of 36,000 clumps per layout. Wind uses shot time. Detail fades from 96 to 155 m. Beyond that, the painted meadow and a single-channel root mask on streets, pavement and road markings keep the broader pattern. The street projection shares D5's limitation at overlapping decks.
- On mildly damaged blocks, some survivors reinforce remaining upper panes after 60–180 local days. A third plank distinguishes these sites. Ruined buildings stay vacant. This represents signs of habitation only.
- `aging: false` disables the D8 additions. `weeds: 0` removes the new vegetation and root beds. `decay: 0` suppresses corrosion. The D5 `traces` switch and D7 `density.zombies` remain independent. `density.shelters` still controls all window traces. After preparation, `city.stats.disaster.wildClumps` includes `shrubs` across the layout when late weathering is active.

Run `node --test pipeline/h3/apocalypse-reclamation.test.mjs pipeline/h3/stage-city.test.mjs`. Compare the D7 camp view and `cam=135,26.1,-387.5,118,25.6,-391` on days 0, 12, 30, 90, 180 and 365 with the same daylight and shot time. Check `cam=729.9,25,-296,728.86,26.02,-302.14` at 11.8 s for a reinforced window on day 365.

### V2 D9 | Disaster detail and flight checks

World Viewer and staged Film share the same camera policy for active W01 sites. Day zero retains the original city materials. This is a rendering optimization. Incident selection, placement indices, anchors, collision geometry, street masks, power, smoke sources and shot time remain independent of the camera.

- Each tile level batches ordinary opaque kit colours into one vertex-coloured mesh per visibility group, with a separate batch for weathered walls and roofs. The extra colour attribute costs six bytes per vertex of these batches. Normalized linear RGB16 keeps the dark end of the palette. Painted materials, light sources, transparent panes, fire, traces, corrosion and tower glazing keep their own shader paths.
- Loose automatic luggage, glass, paper, rubbish and remains share a conservative bounding sphere per level. Hide the group when the nearest edge is beyond 200 m at 50° vertical FOV. The projection factor follows effective FOV, including zoom, clamped to 0.72–1.75. Solid props, authored sites, wrecks and landmarks keep their normal kit levels. Street detail is selected directly from the current layout-space camera so reverse seeks need no visibility history.
- The 270 m background walker limit is unchanged. Reject a route before animating it only when the entire path, including height variation, is beyond that limit. Use the bounds of plant instance origins for the 155 m fade cutoff. The independent D6 skyline and smoke remain visible past these ranges. Interactive preview returns from 720p to 1080p when stationary in Auto. Film retains its configured output resolution.

Run `node --test pipeline/h3/apocalypse-lod.test.mjs pipeline/h3/stage-city.test.mjs` and the full `pipeline/h3/apocalypse-*.test.mjs` set. In BEL_downtown use the D7 camp view and compare days 0, 1 (hour 6), 3, 12, 30, 90, 180 and 365 (hour 18.5 for days 3 onward), at sky hours 14 and 18.5. Hide the date and check outbreak, collapse and regrowth at the same pose. Verify a far jump and return, zoom and a 6 s → 481 s → 6 s seek. Check a translated Film stage with 90° yaw and disposal.

For the interactive budget use a warmed route, Auto while moving, three passes of 120 intervals in alternating directions at 1280 × 720. Interpolate eye and target linearly. Record FPS, p95 frame interval, renderer calls and triangles separately per route. Check pending tile work is zero. Target at least 30 FPS per pass. Cold loading and offline film rendering are separate measurements.

| Route | First camera | Last camera |
| --- | --- | --- |
| Camp | `154,26.1,-361,137,24.9,-365` | `160,26.1,-367,137,24.9,-365` |
| Ascent | `185,38,-389,40,32,-391` | `246,172,-247,94,53,-405` |
| Skyline | `665,365,493,-142,54,-220` | `1565,870,1670,0,65,-90` |

---

## 3. Layer 1 — Ground, Shader & Blackout (`city-paint.js`, `city-streets.js`, `city.js`, `sky.js`)

- **`city-paint.js` (`uDecay` uniform, `0..1` derived from `day`):**
  - `grass`: shift `uPLo` / `uPMid` / `uPHi` progressively toward dry olive/straw (`day 15 → 60`).
  - `pave` (`sidewalk`, `concrete`, `stone`): add low-frequency grime blotches, moss/dirt darkening near edges, and sharper slab-crack contrast.
  - **Road weathering (`city-streets.js`):** when `disaster` is active, tint asphalt with darker oil/soot patches and extra hairline cracks; fade lane markings slightly (`day >= 20`).
- **Kerb & crack weeds (`city-paint.js createTufts`):**
  - Currently `tufts` render where the top-down mask sees `"grass"` (`k === "grass"`).
  - Add a kerb-crack weed pass for `day >= 10`: allow tufts along pavement/road boundaries (`onWalk` edge / road cracks) at lower density so grass visibly reclaims street edges.
- **Blackout (`city.js`, `sky.js`):**
  - When `blackout === true`, skip adding `glass` / `glass_shop` / `lamp_glow` to `city.glow` and force `massGlow: false` so `sky.js` leaves windows and street lamps dark at night.
  - When `blackout === "partial"`, keep only a seeded ~5% of `~mass` windows (emergency generators).
  - In `city-streets.js`, traffic light heads stop glowing solid green/red when `blackout` is on (replaced by unlit lenses or a single rare flashing amber).

---

## 4. Layer 2 — Building Damage Params (`kit.mjs` & Building Models) — IMPLEMENTED

Add an optional non-breaking parameter `damage` to City Kit building/large models (`shopfront_walkup`, `detached_house`, `rowhouse`, `office_midrise`, `office_tower`, `residential_tower`, `gas_station`, `parish_church`):

```js
// Passed by city.js when disaster is active; omitted (0) in normal mode & default model-check
damage: { level: 0..3, seed: <int> }   // 0 = intact, 1 = looted/broken, 2 = scorched/battered, 3 = structural
```

**Implemented drawing & engine rules (`channel/atlas/kit/kit.mjs` `applyBuildingDamage` + per-model Level 2–3 hooks, verified via `model-check.mjs --damage --stress=300` with `MIN_SEP >= 0.008` m):**
- **Level 1 (Looted / Barricaded):**
  - Splits large glazed shop/curtain bays (`gw >= 3.8 || gh >= 5.0`) into discrete broken bays, replaces selected `glass_shop` / `glass` panes with dark interior recess (`screen_off` / `gun_black`) + jagged triangular glass shards (`glass_clear`).
  - Adds varied timber barricades (`wood`, proud by ≥ `0.014 m`, clamped within `0.185 m` below `y = 2.4 m`): crossed planks, crooked plywood + batten, or partial lower planks; pried/half-open corrugated roller shutters (`metal_dark`/`metal`) on ground-floor shops & gas-station service bays; dry foliage/planters (`soil` / `trunk_dk`).
- **Level 2 (Fire-damaged / Battered):**
  - Includes Level 1 + multi-storey climbing `soot` plumes (`proud >= 0.014 m` over aligned upper boxes), scorched canopies/balconies/porch rails, missing curtain-wall fins, torn shutters, burnt gas pumps / darkened price pylons, and safe `tiltPart` on wall signs & small awnings (`minY >= 2.45 m`, skipping wide canopies > `7.5 m`).
- **Level 3 (Structural — `day >= 10` or near `burn` hotspots `< 22 m`):**
  - Structural collapses directly inside the building geometry (L-split top floors / notched `cornice` & `parapet` + recessed `concrete` `'collapsed slab'` + `rubble block` + cut-wall `soot` + bent `metal_dark` `'exposed rebar'`), pitched roof burn-through with exposed `wood` rafters (`detached_house`, `parish_church`), snapped chimneys, bent finials/flagpoles/antennas.
- All building choices remain deterministic from `(p.seed, p.damage.seed)` without shifting intact Day-0 PRNG draws, and obey LOD2 triangle budgets (`BUDGETS.building` / `BUDGETS.large`). Verify with `node pipeline/atlas/model-check.mjs <id> --damage --stress=300` and inspect with `node pipeline/atlas/model-preview.mjs <id> --damage all` or `--street --city BEL --damage mix`.

---

## 5. Layer 3 — `apocalypse_kit` Catalog Spec (`channel/atlas/kit/models/`)

New prop models to build under City Kit v1/v2 (`docs/world-atlas-models.md`), using **palette slots only** (`palette.json`) and **zero gore/blood**:

### 5A. `apocalypse_debris.mjs` (`group: 'prop'`, `zones: all`)

| `piece` | Size ~ (m) | Visual & Palette Slots | Notes / Z-fighting Rule |
|---|---|---|---|
| `paper_scatter` | `3.0 × 0.03 × 3.0` | 8–18 curled/angled rectangles (`paper`, `sign`, `cardboard`), varied yaw & slight tilt | Raised `y = +0.015..0.03 m` over surface; `solid: false` (no collider) |
| `trash_pile` | `1.6 × 0.55 × 1.4` | 2–4 squashed `k.ball` bin bags (`plastic_black`), crushed `cardboard` box, tipped bin (`metal_dark` / `plastic_green`) | Placed near kerbs/alleys; `lod: 1` for small bits |
| `glass_spill` | `2.4 × 0.02 × 1.2` | 10–20 thin flat triangles (`glass_dark`, `glass_clear`) fanned outward from shopfront | `y = +0.012 m`; `solid: false` |
| `rubble_mound` | `2.2 × 0.65 × 1.8` | Clustered angled chunks (`concrete`, `stone`, `wall_a`) + 2–3 bent `k.limb` rebar (`metal_dark`) | Registers collider; placed at damaged walls/collapsed corners |
| `luggage_spill` | `1.8 × 0.45 × 1.6` | 1 open suitcase (2 angled halves), 1–2 duffel bags (`fabric`, `leather`, `plastic_red`), scattered cans/bottles | Placed beside `abandoned` evacuation cars |
| `cart_tipped` | `1.1 × 0.65 × 0.9` | Wireframe-style shopping trolley (`metal`, `plastic_red` handle) tipped on its side (`rotZ: 78°`) | Placed near `big_box_store` / `shopfront_walkup` |
| `skid_scorch` | `4.5 × 0.02 × 2.2` | `variant: 'skid'` (curved dual tyre streaks in `soot`/`tire`) · `variant: 'scorch'` (irregular radial blast soot patch) | `y = +0.055 m` on carriageway (clear of `+0.045 m` markings); `solid: false` |

### 5B. `apocalypse_infra.mjs` (`group: 'prop'`, `zones: all`)

| `piece` | Size ~ (m) | Visual & Palette Slots | Notes |
|---|---|---|---|
| `fallen_pole` | `5.5 × 1.2 × 1.4` | Snapped street lamp or traffic signal base + bent shaft (`metal_dark`) lying across kerb + sagging `k.cable` wires (`cable`) | Registers collider along fallen shaft |
| `broken_hydrant` | `1.6 × 0.6 × 1.6` | Tilted/sheared hydrant body (`plastic_red`, `metal`) + flat puddle patch (`water`, `y = +0.012 m`) | Placed on pavement edges near crashes |
| `burnt_tree` | `3.5 × 6.5 × 3.5` | Bare blackened `trunk` + ragged leafless branch `k.limb`s (`soot`, `trunk_dk`) | Replaces `street_kit` trees within ~15 m of `burn` hotspots / Level 2–3 buildings |
| `looted_shelf` | `1.8 × 0.8 × 1.4` | Tipped metal shop rack (`metal`) or 2 scattered café tables/chairs (`wood`, `plastic_white`) | Placed on sidewalks outside Level 1–2 shops |
| `checkpoint_ruin` | `5.0 × 1.6 × 3.5` | Displaced `concrete` jersey barriers (2–3 angled), torn `tan` sandbags, collapsed `olive`/`fabric` tarp pole, empty `olive` ammo crates | Placed at major junctions & bridge approaches |

### 5C. `apocalypse_remains.mjs` (`group: 'prop'`, `zones: all` — **No Blood / No Gore**)

> **Content safety:** Every variant uses clean toon shapes and palette slots (`paper`/`concrete` for dry bone, `fabric`/`rubber`/`olive` for clothing). **Zero red stains, zero open wounds, zero gore.**

| `piece` | `pose` / Variant | Visual & Palette Slots | Placement Rule |
|---|---|---|---|
| `corpse_slump` | `prone` \| `wall_sit` \| `car_door` | Articulated stylized body in torn `fabric`/`olive` clothes + boots (`rubber`), pale muted head/hands | Used `day 1–12`; placed beside crashes, checkpoints, or slumped against walls |
| `skeleton_clean` | `prone` \| `wall_sit` \| `crawl_reach` \| `barricade_fall` | Stylized cartoon skull (matte `paper` sphere with dark `gun_black` eye sockets), ribcage + spine + limb bones (`paper`/`concrete`) partially covered by torn `fabric` jacket/trousers | Used `day 10–60+`; `crawl_reach` reaches toward open car doors or dropped supplies |

---

## 6. Layer 4 — Contextual Cluster Generator (`channel/h3/engine/city-disaster.js`)

Hooked directly inside `createCity()` in `channel/h3/engine/city.js` when `disaster` is present (and exposed via `city.disasterStats`):

1. **Suppress Normal Parked Cars:** Filter out `street_kit` placements with `p.piece === "car"` inside affected tiles (or retain ≤ 10% untouched on quiet residential side streets).
2. **Respect `world.city.clear`:** Never spawn disaster obstacles, wrecks, or bodies inside `clear` circles (`[[x, z, r]]`) so the main acting/combat stage remains controllable by `scene.json`.
3. **Graph & Site Analysis (from `layout.roads`, `layout.lots`, `G.bridges`):**
   - **Junctions:** Detect road intersections (arterial×arterial, arterial×drive, bridge approaches). Spawn `checkpoint_ruin` + 1–2 `emergency` (`police` / `riot_van`) or `military` (`humvee`) vehicles in `wrecked`/`burnt` state + `skeleton_clean` / `corpse_slump`.
   - **Evacuation Corridors:** Along arterials, freeways, and near `hospital` / `shopping_mall` lots, place 3–10 vehicle clusters from Item Kit (`car`, `van`, `pickup`, `bus`) using `carSeat`-style 4-wheel ground alignment (`surfaceAt`), rotated ±12–65° across lanes or mounted onto kerbs, mixing `abandoned`, `wrecked`, `burnt`, and `overturned` (bus), plus `skid_scorch` and `luggage_spill`.
   - **Shopfront Spill:** Outside `shopfront_walkup` / `big_box_store` lots, align `glass_spill`, `looted_shelf`, `cart_tipped`, `trash_pile`, and `paper_scatter` along the storefront pavement (`pavementSpot` / lot front tangent).
   - **Road & Pavement Props:** Sprinkle `paper_scatter`, `fallen_pole`, and `burnt_tree` deterministically by tile seed.
4. **Geometry Merging & Colliders:**
   - Merge static `apocalypse_debris` / `apocalypse_infra` / `apocalypse_remains` meshes into the same per-tile, per-slot `buf` batching used by `city.js` (`buildLevel`) so draw calls stay low.
   - Build Item Kit vehicles (`car`, `van`, `pickup`, `bus`, `emergency`, `military`) through `city.js` tile builder (or `items.js` LOD0/1/2 mesh extractor) and push an oriented bounding box `{ id, model, center, half, rot, h, y0 }` to `city.colliders` for every wreck, barrier, rubble mound, and fallen pole so actors, `crowd-sim.js`, and `camera-kit.js` (`avoidCity`) route around them.

---

## 7. Layer 5 — Ambient Disaster FX (`channel/h3/engine/city-fx.js`)

Attached in `director.js` after `city` and `fxScene` mount, evaluated purely from timeline `t`:

- **Distant Smoke Plumes:** Up to 4–6 `burn` hotspots / Level 2–3 scorched buildings emit slow-rising dark smoke columns (`fx-core.js` smoke pool, culled when camera distance < 35 m or > 900 m to protect pool budgets and avoid close-up washout).
- **Wind-Blown Street Motes:** Low-altitude `ash` and `paper` particles (`fx-expand.js` `motes` pattern) drifting across streets in a box around the active camera along `sky.wind`.
- **Dying Emergency Lights & Sparks:** Selected `wrecked`/`abandoned` police cars or ambulances pulse dim `light_red`/`light_blue` beacons via deterministic `sin(t)` + battery-flicker hash; `fallen_pole` tips emit brief spark bursts (`fx-core.js` spark pool) at seeded timestamps.

---

## 8. Implementation Roadmap (D1 → D6)

> **Git & Ownership Protocol (`docs/world-roadmap.md` §3–§5):** While active W5/W6/W7 work sits on `main`, implement engine phases (`city.js`, `city-paint.js`, `city-disaster.js`, `director.js`) on a dedicated branch/worktree and merge cleanly; new kit models (`apocalypse_*.mjs`) can be authored in `channel/atlas/kit/models/` and checked with `model-check.mjs`.

| Phase | Scope | Files Touched | Gate & Verification |
|---|---|---|---|
| **D1 — Decay & Blackout** | `world.city.disaster` config, `uDecay` grass/paving weathering, kerb weed `tufts`, blackout (`city.glow` + `massGlow` + traffic lamps) | `city.js`, `city-paint.js`, `city-streets.js`, `director.js`, `validate.mjs` | Compare snapshots of `BEL_downtown` at `day: 0, 3, 25, 45` (day + night `sky`) |
| **D2 — Building Damage (DONE)** | `damage: { level, seed }` in `kit.mjs` (`applyBuildingDamage`) + 8 building/large models (broken/jagged glass, 3 barricade styles, pried roller shutters, climbing soot plumes, tilted signs, Level 3 corner collapse / roof burn-through) | `kit.mjs`, `shopfront_walkup`, `detached_house`, `rowhouse`, `office_midrise`, `office_tower`, `residential_tower`, `gas_station`, `parish_church`, `city.js`, `model-check.mjs`, `model-preview.mjs`, `preview.js`, `street.js` | `model-check.mjs <id> --damage --stress=300` (all 8 pass `MIN_SEP >= 0.008`, LOD budgets); `model-preview.mjs <id> --damage all` & `--street --damage mix` |
| **D3 — `apocalypse_kit` Props** | Build `apocalypse_debris.mjs`, `apocalypse_infra.mjs`, `apocalypse_remains.mjs` (zero gore, stylized clean bones/slumps) | `channel/atlas/kit/models/apocalypse_*.mjs`, `wanted.json` (atlas owner) | `model-check.mjs` + `model-preview.mjs` + owner review in **Kho 3D** |
| **D4 — Cluster Generator** | `city-disaster.js`: replace `street_kit` cars with Item Kit `wrecked`/`burnt`/`abandoned`/`overturned` pile-ups, checkpoints, shop spills, colliders, tile merging | `channel/h3/engine/city-disaster.js`, `city.js`, `build.mjs` (stage Item Kit vehicles + `apocalypse_*` automatically) | `city-view.mjs BEL_downtown` + actor/crowd collider walk-around test + `cam-gate.mjs` |
| **D5 — Ambient City FX** | `city-fx.js`: distant smoke plumes, wind-blown paper/ash motes, dying beacons, snapped-cable sparks | `channel/h3/engine/city-fx.js`, `director.js`, `fx-check.mjs` | `fx-seek-check.mjs` (A → B → C → A pixel match) |
| **D6 — Showcase & Perf Gate** | Dedicated test stage `episodes/_h3_disaster_test/` (Day 1, Day 14, Day 45 shots: eye-level + aerial + night blackout) | `episodes/_h3_disaster_test/` | `validate.mjs`, `snapshot.mjs`, draw-call/FPS check |

---

## 9. Recommended Execution Order

1. **Quickest high-impact start (D1 + D4 vehicle pile-ups):** Already-approved Item Kit vehicles (`car`, `van`, `pickup`, `bus`, `emergency`, `military`) already implement `wrecked`, `burnt`, `abandoned`, and `overturned` states — pairing them with D1 blackout + grass/road decay immediately turns Bellhaven into an outbreak city.
2. **Next (D3 + rest of D4):** Add `apocalypse_debris`, `apocalypse_infra`, and `apocalypse_remains` so intersections, shopfronts, and pavements gain storytelling clutter and clean stylized bodies/skeletons.
3. **Completed (D2) + next (D6):** Building `damage` engine & City Kit support (`D2`) are now implemented and locked alongside `D1`–`D5` in `_h3_disaster_test`; remaining polish is `D6` (`--disaster` episode showcase/gate integration).
