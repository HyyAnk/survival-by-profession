# H3 hero sets — near detail where the camera films (2026-12-11)

**Problem (owner 2026-12-11):** the world (atlas, City Kit at 3 LODs, ground, far city) is made to be seen from street
distance. The camera of a story scene stands 1–5 m from walls, floors and desks, and there the set reads bare: flat
walls, empty floors, no wear, no small things. The owner asked: when a scene films a place, do we put a more detailed
model there and save it?

**Answer:** yes, but by **place**, not by **shot**. Detail added per shot would differ from one angle to the next and
multiply the work. Detail belongs to the place (made once, saved, reused: canon); the story's changes belong to the
episode; and which near detail a scene draws is decided by its cameras.

## The three layers

| layer | what | where it lives | who changes it |
|---|---|---|---|
| 0 · world | atlas, City Kit lots at LOD 0–2, terrain, far city | `channel/atlas/…` | world passes (docs/world-roadmap.md) |
| 1 · hero set (canon) | the place's own detail: furniture by building type (`building-prefabs.mjs`) + the **dressing pool** (skirting, switches, sockets, conduits, notices, posters, grime, water marks, scuffs, stains, door mats, papers, litter, desk clutter) | `channel/atlas/sets/<site>/<place>.json` | made by the compiler the first time a real episode films the place; the owner approves (`approved: true`); later only on purpose |
| 2 · episode state | what the story did to the place: barricades (`fortify`), things taken, broken, dropped | `<ep>/h3/sets/<site>__<place>.state.json` `{ remove: [pool ids], add: [prefabs] }` | the episode (never written back into the canon) |
| + · camera filter | which `near` candidates of the pool this scene draws | not saved — computed from the scene's cameras | the compiler, every compile |

**Pool, not picture.** The pool is generated from the PLACE's seed (`hash32(site:place)`), never from a camera, and
saved. Every candidate has a tier: `base` (always drawn: skirting, a switch by each door, one notice, a few scuffs, a
stain, door mats) or `near` (drawn only when a shot of this scene sees it within 9 m: sockets, conduits, more notices,
water marks, papers, litter, desk clutter). Because the camera only FILTERS the canon pool, a thing that two scenes or
two episodes both see is the same thing in the same spot. A changed layout (other room boxes) makes a new pool; the
old file is kept as `<place>.v1.json`.

**Canon only for real episodes at atlas sites.** A real episode (`H3-E0##`) at a place with an atlas `site` writes
`channel/atlas/sets/<site>/<place>.json`. Tests, fixtures (`H3-E9##`, `_…` folders) and places without a site keep
their pool in `<ep>/h3/sets/` (`--sets-local` forces it), so trial runs never write canon.

## What the compiler does

`pipeline/h3/compile-scene.mjs`, after the last camera gate of a stage:

1. `cam-gate.mjs` now reports each shot's camera at its start, middle and end (`report[].views: { pos, look, fov }`).
2. `pipeline/h3/compile/dressing.mjs` → `dressStage({ world, views, avoid, file, stateFile, seed })`:
   loads or makes the pool, drops `near` candidates no camera sees close, drops candidates where this scene has
   furniture against the wall, a mark or an actor's standing / walking spot (0.6 m), a doorway (1.5 m), or something
   already on the desk; applies the episode state.
3. The result goes into `world.prefabs`: one `dressing` prefab per wall (`on: <wall id>`, `cut: "mount"`, so the
   cutaway hides it with its wall), one per room floor (`cut: "keep"`), and small City Kit things as `kit_item`
   (`collider: false`).
4. The console line and `compile_report.json → stages[].dressing` say `base + near of pool (saved set | new set)`.

`--no-dressing` turns it off for one compile.

## Engine

`channel/h3/engine/prefabs-dressing.js` — prefab type `dressing` (`parts[]` in world metres):
- `{ k: "box", p, s, c }` — skirting, switch / socket plates, conduits. Sunk 4 mm into the wall: no coplanar faces.
- `{ k: "decal", t, v, n, p, s, r, o }` — a flat sheet ≥ 10 mm off its surface (owner rule, no Z-fighting) with a
  polygon offset, no depth write, no ink outline. Kinds `scuff stain grime drip paper poster notice tape mat`,
  4 variants each, procedural canvases (papers carry grey bars, never text; posters are colour blocks).

## Rules for agents

- Never hand-edit a canon set file to fix one shot: a shot-only change goes to the episode state file.
- A canon set changes on purpose only (a new version, the owner told), like the atlas.
- New dressing kinds: add the painter in `prefabs-dressing.js` and the candidate in `dressing.mjs`, bump
  `DRESSING_VERSION` (every pool is remade on the next compile of its place — say so to the owner).

## Next steps (not built yet)

1. **Close-up audit** — per stage, render each set-up at its real framing and measure how much of the frame is bare
   surface (flat wall / floor with no detail within 1.5 m); list the bare spots as `gaps` with shot and time.
2. **More place-type kits** — police is built (below); next hospital (curtains on rails, bed screens, charts), shop
   (price rails, baskets, stacked stock), school, fire station. A kit goes in `dressing.mjs` beside `policeKit`.
3. **Exterior hero detail** — the lot a scene films from the street gets a near layer too (door frames, drainpipes,
   kerb wear, litter, posters on shutters) around the filmed door, in the same pool / state / camera scheme.
4. **Ceiling detail** — vents, tile grid, cable trays (only for low cameras looking up).
5. **Owner approval** — a set sheet (the place from 4 fixed angles) to approve a canon set before it is reused.

## Pilot (2026-12-11)

Fixture copy `episodes/_h3_heroset_test` (H3-E900, site `BEL-police`), stage `s04_control_room`: before / after
contact sheets in `episodes/_h3_heroset_test/h3/dress_compare/`.

- Pool of the control room: 267 candidates (skirting 17, grime 25, switches 10, sockets 25, notices / posters 33,
  smudges 22, cracks 5, water marks 8, conduits 3, floor scuffs 52, stains 8, mats 5, papers 35, litter 14, desk
  things 5). Drawn in the scene: 83 base + 40 near; the rest is not seen close by any shot or stands where furniture,
  marks or walk paths are.
- Reuse works: the second compile prints `saved set`; `DRESSING_VERSION` 1 → 2 kept the old pool as `.v1.json`.
- Cost: no images, no AI; one scene recompiles in ≈ 16 s; validate / build / hyperframes check pass.
- Look: floors read as used (scuffs, stains, papers, mats, a box, desk things), walls get water marks, cracks,
  switches, sockets, conduits, a poster / notices. **Still modest at eye level**: the walls of this room are mostly
  hidden behind cabinets, a safe and doors, and the dark dado band swallows skirting and foot grime. The bigger next
  wins are the place-type kits (notice boards, wall-mounted things, shelving with contents) and the close-up audit.
- Snapshot note: on 2026-12-11 the FIRST frame of every `snapshot.mjs` run came out black even with the dressing
  removed (four other headless Chrome processes were on the GPU) — not a dressing fault; render was not tested.

## Place-type kit: police station (2026-12-11)

`dressing.mjs → policeKit` runs for `world.category === "police_station"`. It goes into the canon pool FIRST (tier
`base`: these pieces are the place's identity), each piece on a free wall spot (`findSpot`: clear of furniture, doors,
wall mounts, the other pieces; floor pieces also clear of marks, walk paths and doorways). Generic notices keep out of
the spots the kit took. Pieces by the room's name:

| room (id words) | pieces |
|---|---|
| lobby / booking / anything else | cork notice board with 6–7 sheets, a row of 3 wanted sheets (silhouette, no letters), a framed city map with pins (room > 40 m²), 3 matching waiting chairs (City Kit `furniture/chair`, colliders), a steel shelf unit of archive boxes (collider) |
| control / dispatch / comms | duty roster whiteboard with a marker tray, a framed city map, a radio charger rack (walkies + LEDs), a shelf unit |
| corridor / hall | a small notice board, 2 wanted sheets |
| locker / changing | a coat-hook rail, a small notice board |
| cell / holding | tally marks scratched on the wall (`near`), a rules sheet |
| evidence / storage / archive | 3 shelf units |
| every door into a corridor / lobby | an exit pictogram box over it (running figure + arrow) |

Engine painters added: `cork`, `wanted`, `map`, `roster`, `tally`, `exit`; `dressing` prefabs take `colliders: [{ p, s }]`.
Check pictures: `episodes/_h3_heroset_test/h3/dress_compare/s04_police.jpg` (the scene) and `dispatch_wall.jpg` (a fixed
camera on the dispatch wall, `h3/kitcheck`).

**Show wall + lift (2026-12-11, DRESSING_VERSION 5):** `findSpot` tries the room's BACK wall first (the compiler builds
the back / left walls and films toward them, so it is the set's show wall — a rule from the set, not from a camera, so
the pool stays canon), then the other walls in seeded order. Boards, sheets, maps and the roster may `lift`: when the
wall under them is taken by a cabinet, safe or vending machine they hang over it (bottom 0.15 m above the furniture,
top no higher than 2.65 m). With it the eye-level shots of the test scene (0:15, 0:37, 0:41) show the wanted row, the
notice board and the exit sign on the back wall (`dress_compare/s04_police_backwall.jpg`).

Weak spots: the radio rack reads small. The three places of the fixture
(gym doors, locker room, control room) all compile to the same stand-in 4-room station (no layout per place), so the
locker / cell kits are not seen in their own rooms yet.

## Building plans — one real building per site (2026-12-11, pilot: police station)

**Problem:** without a script `layout`, every place of a site compiled to the same stand-in rooms (`templates.mjs
synthesizeLayout`): the custody suite, the gym doors, the locker room and the control room of Bellhaven Police HQ were
all the same 4-room box, glued onto the street door whatever the room. **Rule (owner 2026-12-11, "thử đồn cảnh
sát"):** a building the story goes INTO is generated once by building TYPE inside its real atlas shell, saved as the
site's canon plan, and every scene shows its own room of it. Hand-modelling a whole building per story is only for the
rare one-off place (a dam, a ship, a lab): a code model in the City Kit, which then is reusable too.

| layer | what | file |
|---|---|---|
| shell | the atlas building: footprint polygon of its city-layout `mass` + its entrance anchor → plan frame (facade inside face z = 0, street on −z, entrance door at x = 0) | `building-plan.mjs shellFrom()` |
| program | the rooms of the type, packed into the shell from the site's seed: front row along the facade (lobby centred on the entrance, windows), a corridor spine, a back row across it, rear rooms behind a back room | `venues.resolve({ category, site, venueId })?.program` |
| canon plan | saved once per site, reused by every scene / episode / sequel; a new shell or `PLAN_VERSION` makes a new one (old kept `.vN.json`) | real episodes `channel/atlas/sets/<site>/_plan.json`, tests `<ep>/h3/sets/<site>__plan.json` |
| scene | `planLayout()`: the room the place names + its door neighbours (the corridor) in PLAN coordinates; "the X doors" / "outside X" = the corridor at X's door + X + open rooms within 9 m; rooms left out keep a shut door in the wall | `layout.plan: true` → `compile/set.mjs` |

- **Match:** the place name (×3), bar (×2) and look (×1) against each room's `words`. No match = the stand-in layout +
  a `layout` gap. A script `building_map[].layout` always wins (no plan); fitting script zones INTO the plan is a next step.
- **set.mjs for plan rooms** (`zone.plan`): every wall stands (`openSide: "none"`, the camera's cutaway hides walls in
  its way); a side shared with some rooms of the scene is walled in pieces (`wall_<zone>_<side>_<k>`); doors sit at
  their plan spot (`door.at` along the wall) in the right piece; lamps every ~5 m; `furnish: false` rooms (gym, stair
  core) get no stock fixtures; one roofed `shelter` box; the city is placed by `layout.cityRef` (the entrance), so the
  street outside is in the same place whichever room a scene shows.
- **Furniture** of a plan room comes from the site's seed (`hash32(site:set)`), not the episode's: the same desks in
  every scene and episode.
- **Dressing per ROOM:** a plan stage keeps one canon dressing pool per room (`sets/<site>/rooms/<room>.json`, tests
  `<ep>/h3/sets/<site>__room__<room>.json`, seed `hash32(site:rooms)`). Faces of one room side are merged (a corridor
  side walled in pieces is one face), seeds / ids come from the room + side + position, and each candidate finds the
  wall piece it stands in by position at dress time — the corridor is dressed the same in every scene that shows it.
  `DRESSING_VERSION` 7: in a plan room the "show" wall (across from the corridor) is dressed first and nothing that
  stands on the floor goes against the corridor side (cameras cut through it); the locker room gets a locker row
  (`POLICE.lockerRow`).
- **Whole-floor slab** (`layout.planBox`): one floor 20 mm under and one ceiling 80 mm over the whole ground floor, so a
  camera looking past a cut wall into a room the scene leaves out sees dark floor and ceiling, never the city's lawn
  or the sky.
- **Fixtures** (`building-prefabs.mjs`) may stand against any wall of a plan room except its corridor side.
- **Cameras of a door scene** ("the gym doors"): `layout.camFrom` (180 for a back-row door) turns every `from` of the
  compiler so the cameras stand on the corridor side, never inside the room behind the door; the door
  (`layout.focusDoor`) and the wall it stands in go into every shot's `cut.keep`; who is still inside the room behind
  the door is not framed (the door is the picture).
- **cam-gate `CAM_DOOR_FLOAT`:** a door kept while its wall is cut would float; compile-scene drops it from `keep`.
- **Police program** (ground floor): front row `lobby` (front desk, bench, entrance + glass doors to the corridor) ·
  `duty_office` · `kit_store` · `canteen` | `briefing` · `cid_office` · `interview`; `corridor` (3.4–3.8 m); back row
  `gym` (double `gym_doors`) · `stair` (`main_stair`) · `lockers` (`locker_bench`) · `control` (`screen_wall`,
  `radio_desk`) · `custody` (`booking_desk`, `bench`) · `cells` (`cell_1…4`, `cell_hatches`, via `cell_gate`); rear
  `sally_port` (van dock, `dock_shutter` from custody, `yard_gate` out). Corridor marks `<room>_foot` stand by each door.
- `--no-plan` turns it off; `stage.plan` in the compile report says which file, room and rooms.

### Pilot result (2026-12-11, `episodes/_h3_heroset_test`, BEL-police)

Plan 65.4 × 34.8 m in mass 654's shell; the 4 scenes: s01 custody suite → custody + corridor + cells + sally port;
s02 gym doors → corridor + gym + stair + CID office (across); s03 → lockers + corridor; s04 → control + corridor. One
city origin / yaw for all four; the corridor's dressing is the same in every scene that shows it (one pool). Sheet:
`python pipeline/h3/plan-sheet.py <plan.json> <out.png> --scenes <ep>/h3`.

**Weak spots left at the end of the pilot (2 fix-round cap, owner 2026-12-11):**
- s02 3–12 s: the dead stand on the corridor side with the officers instead of behind the gym doors (the fight stub
  routes them through the shut door — a choreography gap, not the plan); 25–52 s the officers are buried / out of
  frame; the CID office's floor across the corridor reads as a gym floor in the foreground.
- s02 3 / 12 s, s03 1–3 s: a high camera over a cut room still sees lawn / street past the building's outer walls.
- s03: the locker row stood on the far wall the camera cut away; last change (back-row rooms filmed from the corridor
  side, `camFrom` 180) compiled + validated but NOT looked at; s01 / s04 cameras turned with it (they read OK before).

**Open (next steps):** upper floors (the stair core leads nowhere yet); fitting a script `layout` into the plan;
programs for hospital / school / shop / warehouse; `% STAGE` marks when the script has no H3 layout; a high camera over
a cut room still sees the street beyond the building's walls (the cutaway has no roof over neighbours).

## W10 plug-in boundary (P0a)

The original police program, role-based dressing and room marks live in
`pipeline/h3/compile/venues/police_station.mjs`. Its sample status is review. The ground-floor pilot stays available
to existing episodes during the transition. New unit modules enter production through owner approval. The registry
uses the catalog for named sites and `meta.types` for generic sites. An explicit `venueId` resolves a site with
several tenants. Plan scenes carry that choice into the dressing pass. New modules include their id and version in
both plan and dressing signatures. The legacy pilot keeps its pre-extraction signatures and output.

For isolated room checks, use `node pipeline/h3/venue-check.mjs police_station --rooms lobby,control`.
See `docs/h3-venue-sets.md` under P0a for evidence, exit codes and limits.

## Multi-level venue scenes (P0b)

The compatibility police unit still represents its legacy ground floor. New storey programs use
`pipeline/h3/venue/storeys.mjs` via the same `makePlan`, `loadOrMakePlan` and `planLayout` entry points.
Each room id identifies one floor. Word matching searches all levels, and doors to adjacent rooms and
vertical links use different graphs. The plan checker follows both. See [the W10 program fields](h3-venue-sets.md#p0b-implementation-and-verification).

A shot works at local y = 0. `world.storey` records the selected level, elevation, bounds, links and structural voids.
`world.city.floorElevation` lowers city geometry, colliders, ground queries, trees and camera blockers by the same
distance. The stage keeps the visible rooms and recessed backing in place of rooms behind the cut walls.
High camera cuts on a legacy plan can extend the floor beyond its slab without changing the canonical set.
The gallery floor, the scale figure and dressing candidates avoid the open shaft. Stage marks named
`<room>_up` and `<room>_down` identify the landing and its link for a change of shot.


### W10 spatial programs

Use [the P0c spatial contract](h3-venue-sets.md#p0c-implementation-and-verification) for an explicit site, basement,
deck or cabin. The saved plan shares a single entrance frame. `planLayout` chooses a level and exposes its local
room geometry. A site uses the W5 lot boundary. Below-grade stages exclude city and sky. A vessel keeps the actors
and camera in local coordinates while the surrounding view follows the H3 transport frame.
