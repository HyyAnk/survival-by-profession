---
story_id: H3-E904
production_method: H3
production_note: "S3 compiler Wave 7 survival life kit fixture (2026-12-11) — NOT a real episode."
format: one-video
days: "0-60"
status: locked
locked_on: 2026-12-11
title: "Compiler fixture: Day 3 in the flat"
world: { id: W01, name: "Zombie outbreak" }
profession: { name: "Building caretaker" }
home_city: BEL
combat: { level: ORDINARY, gun_level: ORDINARY }
protagonist:
  track: Male
  age: 34
  look: "short dark hair, olive jacket, dark trousers"
  voice: { sex: M, age: 34, tone: "steady, low" }
supporting:
  - id: stranger
    name: "Marek Cole"
    who: "a bitten stranger hiding in the stairwell"
    look: "shaggy brown hair, grey hoodie, dark jeans"
    voice: { sex: M, age: 31, tone: "hoarse, tight" }
extras:
  - { who: "infected", look: "grey hoodie" }
loadout:
  - { day: 0, right: hammer.claw, left: bag.duffel, belt: [radio.walkie, zip_tie.standard], weapon: "claw hammer", source: "caretaker toolbelt" }
props:
  - { name: "the claw hammer", item: hammer.claw }
  - { name: "the wooden plank", item: plank.plank }
  - { name: "the nails", item: fixings.nail }
  - { name: "the canned food", item: food_can.can }
  - { name: "the spoon", item: cutlery.spoon }
  - { name: "the lighter", item: fire_starter.lighter }
  - { name: "the storm lantern", item: camp_cook.lantern }
  - { name: "the duffel bag", item: bag.duffel }
  - { name: "the steel chain", item: cutters_lock.chain }
  - { name: "the walkie radio", item: radio.walkie }
  - { name: "the zip tie", item: zip_tie.standard }
  - { name: "the water bottle", item: bottle.water }
building_map:
  - place: "the third-floor flat"
    bar: "THIRD-FLOOR FLAT"
    site: BEL-library
    look: "a narrow kitchen beside a living room with a boarded window, a PC desk, and a heavy front door"
    layout:
      zones:
        - { id: kitchen, state: held, what: "the narrow kitchen corner" }
        - { id: living_room, state: held, what: "the main living room and desk corner" }
      marks:
        - { id: kitchen_drawer, zone: kitchen, item: furniture.filing_cabinet, what: "the tall supply cabinet" }
        - { id: kitchen_fridge, zone: kitchen, item: appliances.fridge, what: "the fridge against the back wall" }
        - { id: kitchen_shelf, zone: kitchen, item: furniture.shop_shelf, what: "the pantry shelf" }
        - { id: living_table, zone: living_room, item: furniture.table, what: "the wooden dining table" }
        - { id: front_window, zone: living_room, what: "the street-facing window" }
        - { id: tally_wall, zone: living_room, what: "the chalk tally wall beside the window" }
        - { id: pc_desk, zone: living_room, item: workstation.desktop_pc, what: "the computer desk and office chair" }
        - { id: watch_chair, zone: living_room, item: furniture.chair, what: "the watch chair near the window" }
        - { id: captive_chair, zone: living_room, item: furniture.chair, what: "the corner chair" }
      doors:
        - { id: kitchen_arch, kind: opening, zones: [kitchen, living_room], state: open }
        - { id: front_door, kind: wood, zones: [living_room, outside], state: closed }
parts:
  - { n: 1, title: "Day 3 in the flat", days: "3" }
---

### Part 1 · Day 3 in the flat

> DAY 3 · 08:15 · THIRD-FLOOR FLAT
% CAST · You (duffel bag, claw hammer) · total 1
% STAGE · you at kitchen_drawer · bag left hand

You pull open the top drawer of the supply cabinet for spare batteries. [HOOK]
Next you pull open the fridge door to check the cold shelves.
You search the pantry shelf and grab a tin of food.
You stuff the tin into your duffel bag.
You crouch to rummage through the bag on the floor.
You stand to read the label on the last tin.

> DAY 3 · 14:30 · THIRD-FLOOR FLAT
% CAST · You (claw hammer, wooden plank, steel chain) · total 1
% STAGE · you at front_window · hammer right hand

At the front window, you hold a wooden plank across the frame with both hands.
You drive three nails into the board with the claw hammer.
You nail a higher plank overhead.
Then you peek through the gap between the boards.
You wrap the steel chain twice round the front door handles and snap the padlock shut.

> DAY 3 · 20:45 · THIRD-FLOOR FLAT
% CAST · You (storm lantern, canned food, spoon, walkie radio) · total 1
% STAGE · you at living_table

When dusk settles, you flick your lighter.
You light the storm lantern on the dining table.
You sit and eat cold beans from the tin with a spoon by the lantern glow.
Before turning in, you scratch a chalk tally mark onto the wall beside the window.
You cross to the computer desk and type at the keyboard.
You click the mouse across the emergency log.
Your hands tremble slightly in the cold room. [BEAT]
YOU (quiet): "Northbank third floor, block B. Still holding out on day three."
You talk into the walkie radio on the emergency channel.

> DAY 3 · 23:10 · THIRD-FLOOR FLAT
% CAST · You (zip tie) · Marek Cole (bitten stranger, sitting against the wall) · total 2
% STAGE · you at watch_chair · stranger at captive_chair

You sit keeping watch from the chair, scanning the room.
You peek out the window before footsteps scrape behind the door.
Marek Cole pushes up off the wall, clutching a fresh bite on his arm.
STRANGER (hoarse, to you): "Don't lock me out. I can still help."
YOU (steady, to stranger): "Hands out where I can see them."
You step forward and zip-tie his wrists together.
You sit him bound in the corner chair.

> SCORECARD
The building caretaker file closed.
