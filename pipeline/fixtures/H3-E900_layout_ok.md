---
story_id: H3-E900
status: draft
production_method: H3
format: one video
source_doc: "pipeline test fixture for layout / loadout / fortify (docs/script-agent-layout-continuity-prompt.md) — not a real episode"
title: "Fixture: Surviving 60 Days as a Custody Sergeant"
days: "0-60"
world: { id: W01, name: Zombie Apocalypse }
profession: { id: P00, name: Custody Sergeant }
home_city: BEL
protagonist: { look: "short dark hair, navy jumper, ring of keys" }
supporting:
  - name: "Kit Ferris"
    id: kit
    look: "buzz cut, navy overalls, driving gloves"
    voice: { sex: M, age: 24, tone: "quick, nervous" }
    loadout:
      - { day: 2, right: crowbar, source: "the van's tool box" }
building_map:
  - place: "the custody suite"
    bar: "CUSTODY SUITE"
    site: BEL-police
    look: "booking desk, cell corridor behind bars, a roller shutter to the van dock"
    layout:
      zones:
        - { id: lobby, state: held, what: "front desk and benches" }
        - { id: cells, state: lost, what: "the cell corridor", then: [ { day: 12, state: held } ] }
        - { id: dock, state: contested, what: "the van dock behind the shutter" }
      marks:
        - { id: desk, zone: lobby, item: furniture.desk }
        - { id: stairs_up, zone: lobby, what: "stairs to the first floor" }
        - { id: bench, zone: cells }
      doors:
        - { id: front_shutter, kind: roller, zones: [dock, outside], state: closed }
        - { id: cage_door, kind: bars, zones: [lobby, cells], state: locked }
        - { id: dock_door, kind: steel, zones: [lobby, dock] }
  - place: "the hospital roof"
    bar: "HOSPITAL ROOF"
    site: BEL-hospital
    look: "helipad, air units"
props:
  - { id: long_shield, name: "the long shield", item: riot_shield.clear, look: "clear riot shield, a black scorch across it" }
  - { name: "the custody ledger", item: paperwork.logbook, look: "green hardback ledger" }
loadout:
  - { day: 0, right: baton.police, left: long_shield, belt: [pistol.service], weapon: "baton, the long shield, pistol", source: "his own kit" }
  - { day: 8, right: machete, source: "the property store" }
  - { day: 30, lost: [pistol], why: "dropped empty on the landing" }
fortify:
  - { day: 2, zone: dock, at: front_shutter, what: "lockers welded across the shutter", item: locker_safe.metal_locker, broken_day: 23 }
  - { day: 3, place: "the custody suite", zone: lobby, at: desk, what: "the booking desk tipped on its side as a wall" }
---

### Part 1 · The Cage

> DAY 0 · 22:40 · CUSTODY SUITE
% CAST · You (custody sergeant, POV) · Kit · three dead
% STAGE · dead from front_shutter · you at desk (cover) · baton right hand · Kit to cage_door · exit stairs_up
The shutter bangs once, then three times, hard. [HOOK]
KIT (to you): "That's not the wind, Sarge."
You put the desk between you and the dock door.

> DAY 9 · 07:10 · CUSTODY SUITE
% CAST · You · Kit · one dead
% STAGE · you at bench · machete right hand · dead from cage_door
The machete comes down once on the dead man by the bench. [BEAT]
Kit drags the body clear of the cage door.
You wipe the blade on the bench blanket.

> DAY 10 · 18:00 · HOSPITAL ROOF
% CAST · You · Kit
% STAGE · you LEFT by the air units · Kit RIGHT
You count the roofs between here and the river.
Kit points at the smoke over the bridge.
