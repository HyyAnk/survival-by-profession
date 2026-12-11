---
story_id: H3-E903
production_method: H3
production_note: "S3 compiler vehicle + crowd combat + locomotion fixture (2026-12-11) — NOT a real episode."
format: one-video
days: "0-60"
status: locked
locked_on: 2026-12-11
title: "Compiler fixture: convoy and precinct"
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
      - { day: 0, right: carbine.carbine, source: "armoury rack" }
extras:
  - { who: "civilians", look: "plain jacket" }
  - { who: "infected", look: "grey hoodie" }
loadout:
  - { day: 0, right: pistol.service, left: knife.machete, belt: [baton.police], weapon: "service pistol and machete", source: "issue gear" }
props:
  - { name: "the service pistol", item: pistol.service }
  - { name: "the carbine", item: carbine.carbine }
  - { name: "the machete", item: knife.machete }
  - { name: "the baton", item: baton.police }
  - { name: "the patrol car", item: car.police }
building_map:
  - place: "the highway convoy"
    bar: "HIGHWAY CONVOY"
    site: BEL-busdepot
    look: "an open four-lane road in front of the depot yard, abandoned cars"
    layout:
      zones:
        - { id: avenue, outdoor: true, state: contested, what: "the main avenue outside the depot" }
      marks:
        - { id: lane_start, zone: avenue, what: "the starting lane" }
        - { id: wreckage_gap, zone: avenue, what: "the gap past the stalled sedan" }
      doors: []
  - place: "the bridge blockade"
    bar: "BRIDGE BLOCKADE"
    site: BEL-ferry
    look: "wide approach road outside the ferry terminal"
    layout:
      zones:
        - { id: approach, outdoor: true, state: contested, what: "the terminal approach road" }
      marks:
        - { id: barricade, zone: approach, what: "the concrete blockade" }
      doors: []
  - place: "the motorbike escape"
    bar: "MOTORBIKE ESCAPE"
    site: BEL-park
    look: "a straight park-edge avenue past iron railings"
    layout:
      zones:
        - { id: park_road, outdoor: true, state: contested, what: "the road along the park" }
      marks:
        - { id: bike_curb, zone: park_road, what: "where the motorbike stands at the curb" }
      doors: []
  - place: "the precinct hall"
    bar: "THE PRECINCT HALL"
    site: BEL-police
    look: "a long booking desk, front double doors to the street"
    layout:
      zones:
        - { id: dock, state: held, what: "the rear bay" }
        - { id: hall, state: contested, what: "the main booking hall" }
        - { id: street, state: lost, what: "the front steps outside" }
      marks:
        - { id: dock_entry, zone: dock, what: "the rear arch" }
        - { id: booking_desk, zone: hall, item: furniture.desk }
        - { id: side_alcove, zone: hall, what: "the far side of the hall" }
      doors:
        - { id: dock_arch, kind: opening, zones: [dock, hall], state: open }
        - { id: front_doors, kind: double, zones: [hall, street], state: closed }
parts:
  - { n: 1, title: "Convoy and precinct", days: "0", short_title: "Day 0: highway and hall" }
---

### Part 1 · Convoy and precinct

> DAY 0 · 21:10 · HIGHWAY CONVOY
% CAST · You (driver's seat, patrol car, service pistol) · Kit (passenger seat, carbine) · a patrol car · a stalled sedan (blocking the avenue) · eight infected (dead, charging on the asphalt) · total 10
% STAGE · you pistol right hand

You keep your hands steady on the steering wheel of the patrol car as rain sweeps the windscreen. [HOOK]
KIT (quiet, to you): "Three blocked lanes ahead. Keep the speed up."
YOU (flat, to kit): "Hold on."
A dead man leaps straight onto the bonnet and grabs the driver's window frame. [FIGHT] [BEAT]
You wrench the patrol car hard to the left, and throw him off the metal.
Kit leans out the passenger window with his carbine and drops two infected on the shoulder.
Two more stagger into the headlights, and you run them down straight under the bumper.
You slam the patrol car against the stalled sedan, shoving it clear of the lane, then stomp the brakes at the turnoff. [DANGER]

> DAY 0 · 21:40 · BRIDGE BLOCKADE
% CAST · You (driver's seat, pickup truck, pistol) · Kit (in the pickup bed, carbine) · twenty-four infected (dead, blocking the approach) · a pickup truck · total 26
% STAGE · you pistol right hand

Twenty-four infected choke the approach road in a solid wall of grey coats. [DANGER]
Kit climbs up over the cab rail of the pickup bed with his carbine braced. [FIGHT] [BEAT]
You smash straight into the dense pack, sending bodies flying off the bullbar.
Kit throws a grenade into the thickest cluster, and the blast clears half the road at once.
He snaps three quick rounds from the pickup bed to drop the stragglers still closing in.
You stomp the brakes before the barricade and bail out onto the tarmac.

> DAY 0 · 22:05 · MOTORBIKE ESCAPE
% CAST · You (standing by bike_curb, machete, service pistol) · Rhona (by bike_curb) · six infected (dead, sprinting out from the park) · a police motorbike · total 8
% STAGE · you pistol right hand · you machete left hand

A police motorbike idles against the curb under the park lamps.
You rush to the bike and swing a leg over with Rhona climbing behind your waist.
RHONA (shouts, to you): "Corner ahead, two on the right!"
Six infected burst from the park railings and close in beside the saddle. [FIGHT] [BEAT]
You slash down from the saddle with your machete to drop the closest one.
You fire two pistol shots past your shoulder to drop two more, then lay the bike into a sharp left skid around the wrecked turn.

> DAY 0 · 22:30 · THE PRECINCT HALL
% CAST · You (service pistol) · Rhona (police baton) · twenty civilians (fleeing across the hall) · thirty infected (dead, hammering the front doors) · total 52
% STAGE · you at dock_entry · rhona at booking_desk · civilians at side_alcove · civilians to dock_arch · dead from front_doors · pistol right hand · baton right hand

In the precinct hall, panicked civilians bolt past the booking desk toward the rear bay. [WIDE]
You sprint from the dock entry past the booking desk to reach the side alcove.
Two infected break through the glass as you draw, and a third lunges right behind them. [FIGHT]
You drop two in the doorway and Rhona's baton crashes across the third's temple. [BEAT]
Twelve more pour through the shattered gap, and six lie dead across the marble threshold before you step clear.
The rest flood in as the front doors give way completely.

> SCORECARD
The riot police officer file closed.
