---
story_id: H3-E901
status: draft
production_method: H3
format: one video
source_doc: "pipeline test fixture with DELIBERATE layout / loadout / fortify errors (pipeline/fixtures/test-layout.mjs expects each one) — not a real episode"
title: "Fixture: Broken Layout"
days: "0-60"
world: { id: W01, name: Zombie Apocalypse }
profession: { id: P00, name: Custody Sergeant }
home_city: BEL
protagonist: { look: "short dark hair, navy jumper" }
building_map:
  - place: "the custody suite"
    bar: "CUSTODY SUITE"
    site: BEL-police
    look: "booking desk, cells"
    layout:
      zones:
        - { id: lobby, state: held }
        - { id: cells, state: haunted }
      marks:
        - { id: desk, zone: lobby, item: furniture.throne }
        - { id: bench, zone: yard }
        - { id: lobby, zone: lobby }
      doors:
        - { id: front_shutter, kind: portcullis, zones: [lobby, outside] }
        - { id: cage_door, kind: bars, zones: [lobby, attic] }
  - place: "the hospital roof"
    bar: "HOSPITAL ROOF"
    site: BEL-hospital
    look: "helipad"
    layout:
      zones: [ { id: roof, state: open } ]
      marks: [ { id: helipad, zone: roof } ]
props:
  - { item: "the long shield", look: "clear riot shield" }
  - { id: lantern_x, name: "the brass lantern", item: storm_lantern }
loadout:
  - { day: 0, right: baton.police, left: laser_rifle }
  - { day: 5, right: [knife.machete, axe] }
  - { day: 70, lost: [shotgun], why: "never had one" }
fortify:
  - { day: 64, zone: lobby, what: "sofa against the door" }
  - { day: 10, zone: lobby, what: "desk wall", broken_day: 4 }
  - { day: 12, zone: armoury, what: "chain on the armoury door" }
  - { day: 14, place: "the custody suite", zone: lobby, at: window, what: "boards on the window" }
  - { day: 15, zone: lobby, what: "sandbags", item: sandbag_wall_xl }
---

### Part 1 · The Cage

> DAY 0 · 22:40 · CUSTODY SUITE
% CAST · You (custody sergeant, POV) · three dead
% STAGE · dead from front_shuter · you at helipad (cover) · shotgun right hand · exit stairs_up
The shutter bangs once, then three times, hard. [HOOK]
