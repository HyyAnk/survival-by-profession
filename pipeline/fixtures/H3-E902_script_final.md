---
story_id: H3-E902
production_method: H3
production_note: "S3 compiler fixture (2026-12-10) — NOT a real episode. H2-E046 Part 1 scenes 1-3 rewritten in the H3 script format (Đ1 dialogue lines, Đ2 atlas site, Đ3 building_map layout + % STAGE by marks, Đ4 props / loadout / fortify, Đ5 [BEAT] / % SHOW — docs/script-agent-layout-continuity-prompt.md) so pipeline/h3/compile-scene.mjs has an input."
format: one-video
days: "0-60"
status: locked
locked_on: 2026-12-10
title: "Compiler fixture: the custody suite"
world: { id: W01, name: "Zombie outbreak" }
profession: { name: "Riot police officer" }
home_city: BEL
combat: { level: SKILLED, gun_level: SKILLED }
protagonist:
  track: Male
  age: 29
  look: "short dark hair, navy overalls, black body armour"
  voice: { sex: M, age: 29, tone: "flat, calm" }
supporting:
  - id: pruitt
    name: "Sergeant Pruitt"
    who: "the custody sergeant"
    look: "grey hair, white shirt, black tie"
    voice: { sex: M, age: 58, tone: "gruff, loud" }
    loadout:
      - { day: 0, right: custody_keys, source: "the custody desk" }
  - id: rhona
    name: "Sergeant Rhona Pike"
    who: "your riot sergeant"
    look: "grey-blonde crop, navy overalls, black body armour"
    voice: { sex: F, age: 44, tone: "hard, dry" }
    loadout:
      - { day: 0, right: baton.police, source: "her own kit" }
  - id: kit
    name: "Kit Ferris"
    who: "the youngest driver"
    look: "buzz cut, navy overalls"
    voice: { sex: M, age: 24, tone: "quick" }
    loadout:
      - { day: 0, right: pistol.service, source: "his own kit" }
  - id: constable
    name: "Constable Hale"
    who: "the young constable"
    look: "short brown hair, navy shirt"
    voice: { sex: M, age: 22, tone: "scared" }
  - id: teo
    name: "Teo Marsh"
    who: "the operator"
    look: "dark curly hair, brown cardigan, headset"
    voice: { sex: M, age: 35, tone: "quiet" }
extras:
  - { who: "officers", look: "navy shirt, black body armour" }
  - { who: "prisoners", look: "grey hoodie" }
loadout:
  - { day: 0, right: pistol.service, left: long_shield, belt: [baton.police], weapon: "service pistol; long shield and extendable baton", source: "his own kit from the bridge" }
props:
  - { id: long_shield, name: "the long shield", item: riot_shield.clear, look: "a long clear riot shield with a black scorch" }
  - { name: "the service pistol", item: pistol.service }
  - { id: custody_keys, name: "the ring of custody keys", item: keys.iron_keys }
  - { id: armoury_chain, name: "the chain from the armoury", item: cutters_lock.chain }
  - { name: "the van tracker map", item: workstation.tv, look: "a map of the city's police vans on a big screen" }
fortify:
  - { day: 0, place: "the gym doors", zone: corridor, at: gym_doors, what: "the chain through the handles", item: cutters_lock.chain, broken_day: 30 }
  - { day: 2, place: "the gym doors", zone: corridor, at: gym_doors, what: "steel lockers stacked against the doors", item: locker_safe.metal_locker, broken_day: 30 }
building_map:
  - place: "the custody suite"
    bar: "THE CUSTODY SUITE"
    site: BEL-police
    look: "van dock with a roller shutter, a long booking desk, a corridor of steel cell doors"
    layout:
      zones:
        - { id: dock, state: contested, what: "the van dock behind the shutter" }
        - { id: booking, state: held, what: "the booking room" }
        - { id: cells, state: lost, what: "the cell corridor" }
      marks:
        - { id: booking_desk, zone: booking, item: furniture.desk }
        - { id: bench, zone: booking, what: "the holding bench" }
        - { id: cell_hatches, zone: cells, what: "cell doors with open hatches" }
        - { id: cell_4, zone: cells, what: "cell four's door" }
      doors:
        - { id: dock_shutter, kind: roller, zones: [dock, outside], state: closed }
        - { id: dock_arch, kind: opening, zones: [dock, booking], state: open }
        - { id: cells_mouth, kind: opening, zones: [booking, cells], state: open }
        - { id: custody_door, kind: steel, zones: [booking, outside], state: closed }
  - place: "the gym doors"
    bar: "THE GYM DOORS"
    site: BEL-police
    look: "a wide corridor, double doors to the gym with a wired window"
    layout:
      zones:
        - { id: corridor, state: held, what: "the central corridor" }
        - { id: gym, state: lost, what: "the gym, sixty prisoners in zip-ties" }
      marks:
        - { id: stair_foot, zone: corridor, what: "the foot of the main stair" }
        - { id: main_stair, zone: corridor, what: "the main stair up to the armoury" }
      doors:
        - { id: gym_doors, kind: double, zones: [corridor, gym], state: closed }
  - place: "the locker room"
    bar: "THE LOCKER ROOM"
    site: BEL-police
    look: "steel lockers, a bench"
    layout:
      zones:
        - { id: lockers, state: held, what: "the locker room" }
      marks:
        - { id: locker_row, zone: lockers, item: locker_safe.metal_locker }
        - { id: locker_bench, zone: lockers, what: "the bench between the lockers" }
      doors:
        - { id: locker_door, kind: wood, zones: [lockers, outside], state: closed }
  - place: "the control room"
    bar: "THE CONTROL ROOM"
    site: BEL-police
    look: "a wall of screens, a radio desk"
    layout:
      zones:
        - { id: control, state: held, what: "the control room" }
      marks:
        - { id: screen_wall, zone: control, what: "the wall of screens" }
        - { id: radio_desk, zone: control, item: workstation.radio_desk }
      doors:
        - { id: control_door, kind: steel, zones: [control, outside], state: closed }
needs:
  - { kind: move, what: "shield push against a door gap" }
  - { kind: move, what: "wrap a chain through door handles" }
parts:
  - { n: 1, title: "The custody suite", days: "0", short_title: "Day 0: the prisoners are dead" }
---

### Part 1 · The custody suite

> DAY 0 · 22:40 · THE CUSTODY SUITE
% CAST · You (riot police officer, helmet off, long shield, service pistol) · the custody sergeant (keys) · the young constable · three officers (wrestling a prisoner on the booking desk) · five prisoners (dead, cuffed or zip-tied) · total 11
% STAGE · you from dock_shutter · pruitt at booking_desk · officers at booking_desk (pinning a prisoner) · dead at booking_desk · dead at bench · constable at bench (on the floor) · dead at cell_hatches · dead from cell_4 · exit custody_door · pistol right hand · long_shield left hand

You are a riot police officer, and the prisoners you brought in an hour ago are dead. [HOOK]
On the booking desk, a cuffed man in a hoodie bites the officer holding him. [DANGER]
You walk in from the van dock with rain running off your armour, and you draw your pistol. [JOB:REFLEX]
Two officers throw their weight on him, and he keeps snapping at their hands.
By the bench, two zip-tied prisoners drag the young constable to the floor. [DANGER]
Down the cell corridor, grey hands claw through the open hatches.
Through the wall, the gym doors boom: sixty more of your prisoners are in there.
You don't run, and you don't stop walking.
You fire, and the man on the booking desk goes still. [FIGHT] [BEAT]
Ten years of range days put the second shot into the first prisoner at the bench.
The third turns from the constable and comes at you, and you drop it mid-stride.
Cell four's door swings out, and a dead woman lunges straight at your face. [DANGER]
Her teeth are a hand's width from your throat when you fire. [BEAT]
Five shots, five down, and the three officers are still holding a body that doesn't move.
PRUITT (shouts, to you): "They're in custody! Those men are in my custody!"
YOU (flat, to pruitt): "Not since the van."
You change magazines and walk to the cell corridor.
A door booms at the end of the corridor, from the gym. [DANGER]
CONSTABLE (from the floor, to you): "The gym. The ties are snapping."

> DAY 0 · 22:46 · THE GYM DOORS
% CAST · You (pistol, long shield) · Rhona · Kit (pistol) · the custody sergeant (keys) · sixty prisoners (dead, breaking their ties) · total 64
% STAGE · you at gym_doors (shield in the gap) · rhona at gym_doors (at your shoulder) · kit at stair_foot · pruitt at stair_foot · dead from gym · exit main_stair · pistol right hand · long_shield left hand

The gym was never meant to hold anyone, but tonight the cells ran out at forty. [HOOK]
Through the wired window, sixty people in zip-ties are rising off the floor at once. [DANGER]
The double doors bow outward, and the bolt shears with a crack. [BEAT]
You get your long shield into the gap before the doors open wide. [FIGHT]
RHONA (shouts, to you): "Push!"
Arms come over the top of the shield, and you fire under it into the crush.
Kit fires past your ear, and one drops on the threshold.
The doors give a hand's width, and three come through at once. [DANGER]
You drop two, and Rhona's baton takes the third across the temple. [BEAT]
Twelve make it to the gap, and twelve lie in it, and the bodies wedge the doors.
Pruitt runs to the main stair.
He comes back up the stair with a heavy ring of keys and a chain from the armoury.
You wrap the chain through the handles, and the rest of them push on the doors all night.

> DAY 0 · 23:05 · THE LOCKER ROOM
% CAST · You (alone, helmet off) · total 1
% STAGE · you at locker_bench (sitting)

In the locker room, your hands shake too hard to load a magazine. [PAUSE]
Nobody sees that, and that's how you want it.

> DAY 0 · 23:20 · THE CONTROL ROOM
% CAST · You · the custody sergeant · Rhona · Kit · the operator (headset, cardigan) · total 5
% SHOW · the map of the city's police vans, little blue dots on the streets
% STAGE · teo at radio_desk (sitting) · you from control_door · rhona at screen_wall · kit at screen_wall · pruitt at control_door

The control room is a wall of thirty screens, every camera in the city and every van in the force. [HOOK] [WIDE]
You walk to the radio desk.
On one screen, the river bridge where you stood tonight is full of people running from the dead.
One by one, the screens go grey as the cameras die.
Teo scrolls the map of the city's police vans, little blue dots on the streets. [MYSTERY]
TEO (quiet, to you): "U-9 never came in."
TEO (to you): "Its tracker went off at 19:22, just past the bridge."
YOU (to teo): "That was Danny's van."
RHONA (to you): "Then Danny's out there."
On the street camera outside, the dead are turning toward the building. [DANGER] [BEAT]
People think riot police only know how to push a crowd back. [BET]

> SCORECARD
The riot police officer file closed.
