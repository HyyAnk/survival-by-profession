# World building roadmap — START HERE (every agent: Claude Code, Antigravity, Codex, ChatGPT)

The 3D world of the channel (H3) is built by several agents at once. This page is the one door in: what the world is, which
phases exist, which are open, what each agent may touch, and how a piece of work is claimed, checked and handed back.
Detailed rules live in the pages it points to; this page holds no rules of its own except the working protocol (§4–§6).

**Active H3 release · 2026-12-13** — Run `node pipeline/atlas/downtown-build.mjs` in the shared checkout. This is the only publication command. It includes the regional build, junctions, seaport, waterfront and episode cuts. Use the release in `channel/atlas/build/current.json` and the resolver in `pipeline/atlas/current/catalogue.mjs`. Never choose a layout by the highest W number or update an individual generated layout. Extend the source generator and its validations, then rebuild the whole world. The wave notes below describe development history. See [release procedure](world-current.md).

Initial status as of **2026-12-09**. The atlas owner session updates the table in §2 whenever a phase opens, closes or changes owner.

**Greywater · 2026-12-13** — [W38–W45 grade-separated junctions](world-w38-w45.md) adds 16 separate V3 scenes across six cities, including Bellhaven Grand. The shared draft build publishes them after the existing W37 report. See `build/draft/junctions.json` for locations, route checks and layout hashes.

**Greywater · 2026-12-13** — [W19–W27 review and scene links](world-w19-w27.md) covers 19 layouts across six cities. The shared build now regenerates the V3 draft after W18. Keep the approved Atlas V2, W5 sources and episode references intact. The new regional layouts retain their individual wave numbers.

**Aldercrest, Saltmere and Thornwood · 2026-12-13** — [W18 riverfront, port and park streets](world-w18-aldercrest-saltmere-thornwood.md) adds `ALD_river`, `SLT_downtown`, `SLT_harbor`, `SLT_port` and `THW_downtown`. The shared build now covers 11 areas in six cities. Keep all 11 W5 sources and use the unversioned area links for live review. Atlas V2 stays frozen.

**Ironvale and Kestrel · 2026-12-13** — [W17 industrial streets and the Narrows approach](world-w17-ironvale-kestrel.md) adds `IRV_foundry`, `IRV_station`, `IRV_downtown` and `KES_narrows` to the same build as the two Bellhaven areas. Keep all six W5 sources in the shared checkout. Preserve explicit scene versions and the frozen V2 atlas.

**Bellhaven · 2026-12-13** — [W11 B2 and W12](world-w12-langwick.md) are integrated with [W13 street architecture](world-w13-frontages.md), [W14 pedestrian streets](world-w14-streetscape.md), [W15 materials and lighting](world-w15-lighting.md) and [W16 city corridors and Old Harbor](world-w16-bellhaven.md). Ship subsequent city updates to the shared checkout and run `node pipeline/atlas/downtown-build.mjs` there as part of delivery. Use the viewer’s version family (`BEL_downtown` and `BEL_oldharbor` for the current layouts) so ordinary links and open views follow the latest build. Keep review-only variants out of the shared layout list. Preserve frozen Atlas versions and explicit historical scene references.

## 1. Start here (5 steps for a new agent)

1. Read this page to the end (≈ 5 min).
2. Find your phase in §2. If its "Who" column says **one owner** and you were not named as that owner, stop and ask the
   owner: those phases must never have two writers.
3. Read only the pages listed for your phase (never the whole engine or the big build outputs).
4. Claim your piece as §4 says, before writing anything.
5. Finish with the phase's gate green, then the report the brief asks for. Never commit or push unless the owner asks.

## 2. The phases

| # | Phase | Status | Who | Read | Done when |
|---|---|---|---|---|---|
| W1 | **Atlas**: region, 6 cities, districts, landmarks, core program, lots | ✅ v1 approved + frozen | owner session | `docs/world-atlas.md` | — |
| W2 | **Street plans**: real-city-like street network + lots per city | ✅ in atlas v2, frozen | owner session | `docs/world-atlas.md` "Street plans (v2)", `pipeline/atlas/STREETS_BRIEF.md` | — |
| W3 | **City Kit models**: buildings, large sites, landmarks, street props (63 in `wanted.json`) | 🟢 OPEN — 4 approved · 3 review · 1 wip · 55 free | many agents in parallel, one model each | `pipeline/atlas/MODEL_BRIEF.md` → `docs/world-atlas-models.md` | every `pri 1` model approved by the owner (Kho 3D), then `pri 2`, `pri 3` |
| W4 | **Item models**: weapons, carried things, fixtures, vehicles (58 in `items.json`) | 🟡 all built (Antigravity), WAITING for owner review | many agents; fixes go to the model's author first | `pipeline/atlas/ITEM_BRIEF.md` → `docs/item-models.md` | every item `approved`; `changes` notes fixed |
| W5 | **Block generator**: lot polygon → sidewalk, parcels along the streets, tenant building, neighbours, yard / parking, chosen from W3 models + outside-lot riverbanks / piers / pedestrian corridors | 🟢 OPEN 2026-12-10 (owner, plan approved) — `node pipeline/atlas/blocks.mjs <layout>` → `<layout>_w5.json` (v2: plaza / park / houses / inner + industrial/port + `blocks/outside.mjs`, `ground_kit` + `plaza_kit` + `park_kit` + `yard_kit` (`review`) + `detached_house`, gate OK). All 6 cities covered: `BEL_downtown`, `BEL_oldharbor`, `ALD_river`, `KES_narrows`, `IRV_downtown`, `IRV_station`, `SLT_downtown`, `SLT_harbor`, `THW_downtown`. Doc `docs/world-blocks.md` | **one owner**: the W5 session (new files only: `pipeline/atlas/blocks*.mjs`, kit models it claims) | `docs/world-atlas-models.md` §1 + §9, a street JSON in `channel/atlas/versions/v2/streets/` | one downtown sheet of every city rendered from its lots, no overlaps, every core site holds its model |
| W6 | **Ground**: roads, junctions, sidewalks, bridges, rail, water, terrain from the street JSON and atlas lines | 🟢 pass 1 + pass 2 done 2026-12-09 (pass 2: urban quays + piers + real bridges by kind — girder/arch/truss/cable/suspension/lift/viaduct/causeway — + the water look `channel/h3/engine/water.js`; pass 3 streets by another session; see docs/world-ground.md) · pass 1 (owner: "Làm W6 ở đây"): terrain from the atlas layers (`channel/atlas/ground/terrain.mjs`, region map), draped city ground, sea / river / lake surfaces, road decks over water, horizon rings, levelled stage — `docs/world-ground.md`; bridge models done 2026-12-10 (`bridge_kit` + `channel/h3/engine/city-bridge-kit.js`, figures follow decks / slopes with `ground: "follow"`, `docs/bridges.md`); next: rail, tunnels, graded-unit chains for long / curved crossings | **one owner** (branch / worktree) | `docs/world-atlas.md` "Street plans (v2)", `street_kit` model | a city's ground mesh loads with its blocks; bridges drawn where roads cross water |
| W7 | **H3 loader**: city (merged geometry per material, instancing, LOD by camera distance, fog, far plane, colliders, anchors into the director) + items (attach by `grip_*`, pose joints on the timeline, lights, live screens) | 🟢 OPEN 2026-12-09 (owner: W7 first) — pass 1 + 2 done: layout format v1, stand-in Bellhaven downtown, city + item loaders, director hook (`world.city`, cast `items`, oriented colliders, build staging), test episode `_h3_city_test`; next: two-hand grips, joints on the timeline, camera avoiding city buildings | **one owner**: the W7 session (branch / worktree) | `docs/world-loader.md` (format + API), `docs/h3-architecture.md`, `docs/item-models.md` | an H3 test scene drives a street of W3 models and a hero holding W4 items |
| W8 | **Megastructures**: Bellhaven downtown + Bay Bridge, airport, stadium, hospitals, then the other landmarks | 🟢 OPEN as W3 models (`landmark` / `large` groups, pri 2–3) · the named bridges (Bay, Narrows, East Channel, Causeway, Greywater, Ironvale) are DONE in `bridge_kit` (approved 2026-12-10, `docs/bridges.md`) | many agents, one model each | as W3 | as W3 |
| W9 | **Episode-driven**: a new place a script needs (`atlas-fit.mjs` → new atlas version), interiors of a building an episode enters | on demand | owner session (atlas) · episode session (interior set) | `docs/world-atlas.md` "Expanding the world" | the episode's place exists and is `featured` |
| W10 | **Venue sets**: every building type, shop tenant and landmark venue a story enters, built as a film set (program + dressing + states + survival marks) — 224 units in `channel/atlas/venue_sets.json` | 🟢 OPEN 2026-12-11 — platform P0a (plug-in folder + `venue-check`) first, then units by wave | **one subagent per unit** (claim = `pipeline/h3/compile/venues/<id>.mjs`); platform passes one subagent each on a branch | `docs/h3-venue-sets.md`, `pipeline/h3/VENUE_BRIEF.md` | every unit `approved`; `venue-board.mjs` all green |

**Order and what waits for what:**

```
W1 ─ W2 ─┬─ W5 block generator ─┐
         └─ W6 ground ──────────┼─ W7 loader (city) ─ first H3 episode in a city
W3 models (pri 1 approved) ─────┘
W4 items (approved) ─────────────── W7 loader (items)
W8 landmarks: any time, as W3 models;  W9: when a script asks
```

- W3 / W4 / W8 run in parallel now; they need nothing else.
- W5 needs at least one approved model per zone (the `pri 1` buildings); it may start with placeholders for the rest.
- W5 and W6 can run at the same time (different files), but agree on the lot / road coordinate frame first.
- **Painted look** (owner approved 2026-12-10; the default in H3 episodes and the viewer, `world.city.look: "flat"` = old look): grass / soil / paving shaders, leaf-card tree crowns (no ink: renderer `inkMask: "veil"`) + grass tufts near the camera in `channel/h3/engine/city-paint.js`, small hooks in city.js / one line in city-streets.js / the viewer checkbox "Kiểu tranh vẽ (thử)" — `docs/world-ground.md` "Painted look"; stills + frame cost `pipeline/atlas/world-shot.mjs`.
- W7 was opened FIRST (owner 2026-12-09). Its city half defines the layout format the loader reads (`docs/world-loader.md`) and runs on a stand-in layout (models placed along the Bellhaven street plan) until W5 / W6
  write that format; the items half needs nothing else.

**Owner decisions:** the first H3 episode is set in **Bellhaven** (2026-12-09), so Bellhaven downtown goes first in W3 / W5 /
W6 / W7 · W7 opened first (2026-12-09). W5 opened 2026-12-10 for its own session (new files on the shared checkout, never W6 / W7 files; lot ground looks drawn by W5 as `ground_kit` patches). Still open (an agent never decides these):
whether past H2 episodes are canon.

## 3. Who may edit what

| Files | Who |
|---|---|
| `channel/atlas/atlas.json`, `channel/atlas/streets/*.json`, `pipeline/atlas/atlas-build.mjs`, `streets*.mjs`, `atlas-fit.mjs` | atlas owner session only; a frozen version is never edited — a change is a new version |
| `channel/atlas/versions/*` | nobody (written by the freeze) |
| `channel/atlas/kit/kit.mjs`, `palette.json`, `wanted.json`, `items.json`, `model-check.mjs`, `model-preview.mjs` | atlas owner session only — an agent that needs a new kit call or a catalog change asks for it in its report |
| `channel/atlas/kit/models/<id>.mjs` | the agent whose name is in its `meta.author` (§4) |
| `channel/atlas/kit/review_notes.json`, `status: 'approved'` | the owner, through Kho 3D (`Mo Kho 3D.bat`, localhost:4321) |
| W5 / W6 / W7 code (new files under `pipeline/atlas/` or `channel/h3/engine/`) | the named owner of that phase, on its own branch / worktree |
| everything H2 (`channel/h2/`, `pipeline/h2/`, episodes) | not world work — see `CLAUDE.md` |

## 4. Claiming a piece (W3 / W4 / W8)

- The board is the truth: `node pipeline/atlas/model-check.mjs --board` (`--city`, `--items` to filter). Take the first
  `free` id with the lowest `pri` / wave unless you were given one.
- Claim = create `channel/atlas/kit/models/<id>.mjs` with `meta.status: 'wip'` and `meta.author: '<your name>'` BEFORE any
  other work. If the file already exists, it is taken: pick another id.
- Statuses: `wip` → `review` (gate green + sheet judged by you) → `approved` (owner only), or `changes` (owner sent it back
  with notes in `review_notes.json`) → fixed → `review`. A model in `changes` is fixed by its author first; anyone else
  only when the owner reassigns it.
- A `wip` claim with no change for 2 days is stale: the owner session may free it (delete the stub or reassign the author).
- Agent names: `claude`, `antigravity`, `codex`, `chatgpt` (+ a suffix for several at once: `antigravity-2`).

## 5. Working rules for every world agent

- Never two writers on one file. Parallel work = different model files, or different branches for W5–W7.
- The shared checkout is on `main` and used by several agents: model files may be written there; generator / engine work
  goes on a branch or worktree and is merged by the owner session.
- Gates print only problems; run them, fix, run again. Look at your sheet once more before `review`.
- The owner's look rules are in the docs (variety, no text or logos, palette slots only, real sizes). An owner rule that
  is only in Claude's memory reaches Antigravity through `.agents/rules/claude_feedback_part*.md` — read those too.
- Report short: id · full path of the sheet · what you could not do · what the kit lacked.

## 6. Agents without the repo (ChatGPT chat, any web model)

They cannot run the gate or see the sheet, so a repo agent (or the owner) does the intake:

1. Make the work pack: `node pipeline/atlas/model-pack.mjs <id>` → `channel/atlas/kit/packs/<id>.md` (task entry, brief,
   rules, kit API, palette slot names, the approved sample, and the current file if there is one; `--notes` adds the
   owner's review notes for a `changes` round). Claim the id for them first (stub with `author: 'chatgpt'`).
2. Paste or attach the pack in the chat; it answers with one `.mjs` file.
3. Save it over `channel/atlas/kit/models/<id>.mjs`, run `node pipeline/atlas/model-check.mjs <id>` and
   `node pipeline/atlas/model-preview.mjs <id>`, and send back the gate output + `channel/atlas/kit/preview/<id>.png`.
4. Repeat until green and good; then set `status: 'review'`. Only W3 / W4 / W8 models suit this route — never W5–W7.

Agents WITH the repo (Codex, Antigravity) read `AGENTS.md`, which points here, and work like Claude Code.

## Updates (2026-12-11) — W6 Tunnels, Graded-Unit Chains & W5/W3 Expansion

- **W6 Tunnels & Graded-Unit Bridge Chains** ([`docs/tunnels-and-chains.md`](tunnels-and-chains.md)):
  - **Graded-unit chains** (`channel/h3/engine/city-bridge-kit.js`): `claimChain`, `addWedge`, side-branch tie-ins (`tieA`/`tieB`), mitered expansion-joint wedges (`KB.wedges`), polyline bridge streets (`city-streets.js`).
  - **Road, rail & metro tunnels** (`channel/h3/engine/city-tunnels.js`, `city-ground.js`, `city-streets.js`, `city.js`, `director.js`, `rail.js`, `pipeline/atlas/city-layout.mjs`): portal headwalls, flared wing retaining walls, approach cuts + terrain mouth triangle removal, interior bore ribs/lights/walks/tracks, `ground: "tunnel"`, `rails[].tunnels` procedural curved rail tunnels.
- **W3 City Kit Models (`status: 'review'`)**: `yard_kit`, `apartment_block`, `warehouse_shed`, `parking_garage`, `metro_station_entrance` (verified `model-check.mjs --stress=200`).
- **W5 Expansion**: `pipeline/atlas/blocks/industrial.mjs` + `blocks.mjs` + `blocks/houses.mjs` + `blocks/inner.mjs` + `pipeline/atlas/city-layout.mjs` covering `industrial` and `port` lots (`warehouse`, `factory_shed`, `truck_yard`, `workshop`, `container_yard`, `vacant_lot`).
