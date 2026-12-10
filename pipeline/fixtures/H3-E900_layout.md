---
story_id: H3-E900
doc: layout
layout_version: "v1 (fixture for the S3 compiler, 2026-12-10)"
---

# H3-E900 · Layout sheet (fixture)

The data block below is the PROVISIONAL Đ3 format (`docs/script-h3-bridge.md` Đ3) that `pipeline/h3/compile/layout.mjs` reads
until the script-format session lands the real one. One entry per `building_map` place (key = the place without "the").
Zones are laid out by the compiler in order along +x; `size` = [width x, depth z] in metres. A mark is a point people stand at
or a thing (kind: desk, bench, chair, cell, door, double_door, shutter, stair, screen_wall, lockers, window); `side` = the wall
it stands against (back = −z, front = +z, left = −x, right = +x), `at` = [x, z] in the zone (centre = 0, 0) when it matters.
Doors join two zones (or a zone and `outside`); a door that is also a mark shares its id.

```yaml
places:
  custody suite:
    zones:
      - { id: dock, kind: room, size: [6, 7], name: "van dock" }
      - { id: booking, kind: hall, size: [11, 9], name: "booking room" }
      - { id: cells, kind: corridor, size: [12, 3.4], name: "cell corridor", state: lost }
    marks:
      - { id: dock_shutter, zone: dock, kind: shutter, side: left }
      - { id: booking_desk, zone: booking, kind: desk, at: [-1.5, -1.2] }
      - { id: bench, zone: booking, kind: bench, side: front, at: [2.5, 3.6] }
      - { id: custody_door, zone: booking, kind: door, side: back, at: [4.2, -4.5] }
      - { id: cell_hatches, zone: cells, kind: cell, side: back, at: [-2.0, -1.7] }
      - { id: cell_4, zone: cells, kind: cell, side: back, at: [2.2, -1.7] }
    doors:
      - { id: dock_shutter, kind: roller, between: [dock, outside] }
      - { id: dock_arch, kind: open, between: [dock, booking] }
      - { id: cells_mouth, kind: open, between: [booking, cells] }

  gym doors:
    zones:
      - { id: corridor, kind: corridor, size: [16, 5], name: "central corridor" }
    marks:
      - { id: gym_doors, zone: corridor, kind: double_door, side: back, at: [-1.0, -2.5] }
      - { id: stair_foot, zone: corridor, kind: point, at: [5.0, 1.0] }
      - { id: main_stair, zone: corridor, kind: stair, side: right, at: [8.0, 0.5] }
    doors:
      - { id: gym_doors, kind: double, between: [corridor, gym] }

  locker room:
    zones:
      - { id: lockers, kind: room, size: [6, 5.8] }
    marks:
      - { id: locker_row, zone: lockers, kind: lockers, side: back }
      - { id: locker_bench, zone: lockers, kind: bench, at: [0, 0.2] }

  control room:
    zones:
      - { id: control, kind: room, size: [10, 8] }
    marks:
      - { id: screen_wall, zone: control, kind: screen_wall, side: back }
      - { id: radio_desk, zone: control, kind: desk, at: [0.5, -1.4] }
      - { id: control_door, zone: control, kind: door, side: right, at: [5, 2.2] }
```
