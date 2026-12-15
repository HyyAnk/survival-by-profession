# Prompt for the script-writing agent: LAYOUT, MARKS, PROPS, LOADOUT, FORTIFY (2026-12-10)

docs/script-h3-bridge.md Đ3 + Đ4. Copy everything below the line into the script agent (the Script Room has it as
`rules/repo/script-agent-layout-continuity-prompt.md`). H3 scripts only; older scripts ingest unchanged.

Pipeline side: `pipeline/lib/layout.mjs` (ingest + the room's `tools/check.mjs`) → `episode.json → h3 { places, stage, props, loadout,
fortify }`; unknown item ids become `needs` (`episode.json → atlas.needs`, `node pipeline/script-needs.mjs <ep>` suggests close items).
Tests: `node pipeline/fixtures/test-layout.mjs` (fixtures `H3-E900_layout_ok.md`, `H3-E901_layout_errors.md`).

**Where the data lives — in the script frontmatter, inside each `building_map` place (`layout:`), not in `<ID>_layout.md`.** Why: the
locked script is the only file the pipeline reads (ingest, the room's check, the scene compiler); `% STAGE` is checked against the
layout of its scene's place while parsing, which needs both in one file; and one locked file cannot drift from a second one. A prose
`<ID>_layout.md` (sizes, fixed facts) may still be written for people; its camera table is not needed for H3.

---

## New Writing Rule: NAME THE SPOTS, THE THINGS AND WHO HOLDS THEM (owner, 2026-12-10)

Context: the video is built in 3-D. A room is built once from a list of its parts — zones, spots, doors — and every scene in that place
reuses it; the camera moves freely, so "LEFT" and "RIGHT" stop meaning anything. Props are real models from the team's catalog, and
what each person carries is drawn in their hands on every day of the story. Write these as short ids once in the frontmatter, then use
the ids in `% STAGE`. Never metres, never camera words.

### 1. `layout` — each main place: zones, marks, doors

```yaml
building_map:
  - place: "the custody suite"
    bar: "CUSTODY SUITE"
    site: BEL-police
    look: "booking desk, cell corridor behind bars, a roller shutter to the van dock"
    layout:
      zones:                                    # the areas; state = who owns it on Day 0
        - { id: lobby, state: held, what: "front desk and benches" }
        - { id: cells, state: lost, then: [ { day: 12, state: held } ] }
        - { id: dock,  state: contested }
      marks:                                    # spots people stand at, hide behind, run to
        - { id: desk, zone: lobby, item: furniture.desk }
        - { id: stairs_up, zone: lobby, what: "stairs to the first floor" }
      doors:                                    # every way in or out; zones = the two sides
        - { id: front_shutter, kind: roller, zones: [dock, outside], state: closed }
        - { id: cage_door, kind: bars, zones: [lobby, cells], state: locked }
```

- Ids: `lower_case_with_underscores`, unique inside the place (zones, marks and doors share one list). `outside` is always there.
- Zone `state`: `held` (ours) · `contested` · `lost` (the dead own it) · `open` (nobody's) · `sealed` (shut off). Changes go in `then`.
- Door `kind`: `wood` · `glass` · `steel` · `bars` · `double` · `sliding_glass` · `roller` (shutter) · `chain_link` · `temp_mesh` ·
  `palisade` · `farm_gate` · `sliding_gate` · `hatch` · `opening` (a gap with nothing to shut). `state`: `open` · `closed` · `locked` ·
  `broken` · `barricaded`.
- A mark's `item` (optional) = the thing that stands there, from the item catalog (§3). Only places where something happens need a layout.

### 2. `% STAGE` by marks

```
% STAGE · dead from front_shutter · you at desk (cover) · baton right hand · Kit to cage_door · exit stairs_up
```

- Each `·` part = `who` + `from | at | to | by | behind | into | through | past | near | via | on | exit` + an id of THIS place's layout,
  written bare right after that word. `(…)` = a note (cover, crouched, back to the wall).
- A held riot shield always uses the left forearm and hand. In ordinary conversation the speaker or listener turns it beside the left shoulder, leaving the face and chest clear. Use `(ready)` to keep it in front during dialogue. A stowed shield stays on the back. Keep the right hand for any second item.
- `<item> right hand` / `left hand` / `both hands` = what is held; it must be in that person's loadout on that day (§4). Add `(carry)`, `(ready)`, or `(stowed)` only when forcing a specific stance: by default, calm/patrol scenes carry weapons relaxed (baton/axe low by the leg, rifle slung/one-hand), while work/dialogue/climbing/driving automatically stows them, and narration verbs (`draws`, `unslings`, `raises shield` ↔ `holsters`, `slings`, `sheathes`, `lowers shield`, `puts away`) transition smoothly.
- Plain words with "the" stay free prose (`by the air units`); LEFT / RIGHT / FAR / NEAR still work where a place has no layout.

### 3. `props` — the story's objects, each with a catalog id

```yaml
props:
  - { id: long_shield, name: "the long shield", item: riot_shield.clear, look: "clear riot shield, a black scorch across it" }
  - { name: "the custody ledger", item: paperwork.logbook, look: "green hardback ledger" }
```

- `item` = an id from the item catalog (`node tools/items.mjs [word]` in the Script Room lists ids + variants; video repo
  `channel/atlas/kit/items.json`): `model` or `model.variant` (`knife.machete`, `axe.felling_axe`); a variant only one model has works
  alone (`machete`). Door kinds and mark items use the same catalog.
- `name` = what the narration calls it; `id` (optional) when a loadout or `% STAGE` names this very object.
- No catalog item fits? Write your best guess anyway: it becomes a need for the team (never a stop). The old `{ item: "the long shield" }`
  form (name in `item`) is read as a name with no id, and is a need too.

### 4. `loadout` — who holds what, by day and hand

```yaml
loadout:                                       # the hero; every group member has their own inside their entry
  - { day: 0,  right: baton.police, left: long_shield, belt: [pistol.service], source: "his own kit" }
  - { day: 8,  right: machete, source: "the property store" }
  - { day: 30, lost: [pistol], why: "dropped empty on the landing" }
```

- Slots: `right` · `left` · `both` (a two-handed hold) · `back` · `chest` · `belt` (lists). One thing per hand. Put spare long gear on `back` (diagonal across the back by default; auto-moves to `chest` sling if the character wears a `backpack`), chest-slung rifles/binoculars/radios on `chest`, and sidearms/knives/batons/lights on `belt`.
- An entry changes only the slots it names; the rest stay. `lost` takes things away (`all` = everything).
- Values: a prop `id` or an item id. `weapon:` text (v6.2) may stay beside the slots; without slots H3 has to guess.

### 5. `fortify` — what the group builds, and when it breaks

```yaml
fortify:
  - { day: 2, zone: dock, at: front_shutter, what: "lockers welded across the shutter", item: locker_safe.metal_locker, broken_day: 23 }
  - { day: 3, place: "the custody suite", zone: lobby, at: desk, what: "the booking desk tipped on its side as a wall" }
```

- `zone` (and `at`, a mark or door) from the place's layout; `place` only when the zone id exists in two places. `item` optional.
- Days inside the story; `broken_day` after `day`. The build stands in every scene from `day` until `broken_day` — so if the story
  breaks it, write `broken_day`; if it lasts, leave it out. Each Part 1–4 fortification (Writing Rules A4) goes here.

### 6. Check before locking

- [ ] Every place where a scene's action happens has a `layout` (zones, marks, doors with a known kind).
- [ ] Every `% STAGE` id is in the layout of that scene's place; every held item is in the loadout that day.
- [ ] Every prop has a catalog `item` (or knowingly becomes a need).
- [ ] The hero and every group member have `loadout` with hands; `fortify` lists every build with its days.
- [ ] `node tools/check.mjs <draft>` shows no layout / props / loadout / fortify line.
