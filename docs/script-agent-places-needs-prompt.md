# Prompt for the script-writing agent: PLACES ON THE WORLD ATLAS + `needs` (2026-12-10)

Owner go-ahead 2026-12-10 (docs/script-h3-bridge.md Đ2 + Đ6). Copy everything below the line into the script agent (the Script
Room has it as `rules/repo/script-agent-places-needs-prompt.md`). It adds three frontmatter keys. Older scripts still ingest unchanged:
the checks start only once a script uses `home_city`, `site`, `new` or `needs`.

Pipeline side: `pipeline/lib/atlas-sites.mjs` (ingest + the room's `tools/check.mjs` check every id against `channel/atlas/atlas.json`),
`episode.json → atlas { places, needs }`, `node pipeline/script-needs.mjs <ep>` looks every need up (atlas types, items.json,
moves-roadmap) right after locking, so new places / items / moves are batched before the build.

---

## New Writing Rule: EVERY PLACE IS ON THE WORLD MAP, AND THE SCRIPT SAYS WHAT IS NEW (owner, 2026-12-10)

Context: the video team now builds the story in one fixed 3-D world, the World Atlas: one region with six cities (Aldercrest,
Ironvale, Saltmere, Bellhaven, Kestrel, Thornwood), every building on a real lot, real streets, real distances. A place the script
names is a place the team must find on the map or build. When the script says where it is, the team builds it once, the same way in
every scene, and later stories can come back to it. When the script needs something the world does not have yet, saying so early
lets the team make it before the build starts instead of stopping halfway.

### 1. `home_city` — the city the story starts in

```yaml
home_city: BEL          # ALD Aldercrest · IRV Ironvale · SLT Saltmere · BEL Bellhaven · KES Kestrel · THW Thornwood
```

### 2. Every `building_map` place gets `site` (on the map) or `new` (to be built)

```yaml
building_map:
  - { place: "the custody suite", bar: "CUSTODY SUITE", site: BEL-police, look: "cells, booking desk, steel doors" }
  - { place: "the hospital roof", site: BEL-hospital, look: "helipad, air units" }
  - { place: "the flooded car park", new: { type: "car park", city: BEL, near: BEL-mall }, look: "two levels, water to the knee" }
  - { place: "the city from the roof", look: "wide view at dusk" }      # views and flashback places need neither
```

- **`site`** = an id from the atlas bible (`ATLAS_BIBLE.md`): a landmark (`BEL-police`, `ALD-dam`), a reserve (`ALD-R1`) or a lot
  (`ALD-N09-0006`). Grep the bible for the city and the building type; the landmark tables list which jobs each place serves.
- The tracker's venue (`protagonist.trapped_in: "V109 · …"`) already maps to an atlas site: use that site for the main place
  (the check prints it when it is missing).
- **`new: { type, city, near }`** when no atlas place fits: `type` in plain words ("car park", "water tower"), `city` its city id,
  `near` a landmark or city id. It becomes a need (below) automatically — do not list it twice.
- **`bar`** (optional) = the words the Situation Bars use for this place when they differ from `place` (`> DAY 0 · 22:40 · CUSTODY
  SUITE`). Every Situation Bar place must match one `building_map` place (its `place` or `bar` words).

### 3. Travel must fit the map

Moving between places takes the time the bible gives (by foot, bike, car; rivers and bridges included). A journey in Act 2 is a
route on the map: name the places it passes, and let the days match the distance. Never put two places "across the street" that
the map puts kilometres apart.

### 4. `needs` — what the story asks the video team to build

```yaml
needs:
  - { kind: item, what: "riot shield with a cracked visor" }
  - { kind: move, what: "two people carry a stretcher up a stair", day: 33 }
  - { kind: other, what: "a bus burning on its side across the bridge", day: 31 }
```

- `kind`: `place` (only when it is not already a `new:` place) · `item` (a prop, weapon, vehicle) · `move` (an action a figure
  does) · `other` (an effect, a big set piece). `what` in one plain sentence; `day` when it matters.
- List only what is unusual for this world. Everyday things (doors, cars, guns, stairs, walking, fighting) need no line.
- This is not a wish list: the story still has to work if the team builds a close stand-in.

### 5. Check before locking

- [ ] `home_city` set; every `building_map` place has `site` (found in the bible) or `new` (views / flashbacks excepted).
- [ ] Every Situation Bar place matches a `building_map` place (`place` or `bar`).
- [ ] Travel days fit the distances in the bible.
- [ ] Unusual items, moves and effects are in `needs`.
- [ ] `node tools/check.mjs <draft>` shows no place / needs warning.
