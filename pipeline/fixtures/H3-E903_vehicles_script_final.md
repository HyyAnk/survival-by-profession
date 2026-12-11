---
story_id: H3-E903
production_method: H3
production_note: "S3 vehicle & mounted combat fixture (2026-12-11) — NOT a real episode. Tests car transit/dialogue, Wave 6e window slap/reach/bonnet/brake-throw/drag-out/ram, Wave 6d motorbike melee/gunfire & plow shove, and moving pickup bed rescue."
format: one-video
days: "0-60"
status: locked
locked_on: 2026-12-11
title: "Compiler fixture: road breakout"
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
  - id: kit
    name: "Kit Ferris"
    who: "the young driver"
    look: "buzz cut, navy overalls"
    voice: { sex: M, age: 24, tone: "quick" }
    combat: { level: SKILLED, gun_level: SKILLED }
    loadout:
      - { day: 0, right: pistol.service, source: "his own kit" }
  - id: rhona
    name: "Sergeant Rhona Pike"
    who: "your riot sergeant"
    look: "grey-blonde crop, navy overalls, black body armour"
    voice: { sex: F, age: 44, tone: "hard, dry" }
    combat: { level: ELITE, gun_level: ELITE }
    loadout:
      - { day: 0, right: carbine.carbine, source: "armoury carbine" }
  - id: cleo
    name: "Cleo Park"
    who: "the paramedic"
    look: "brown ponytail, green overalls"
    voice: { sex: F, age: 31, tone: "steady" }
extras:
  - { who: "dead", look: "grey hoodie" }
loadout:
  - { day: 0, right: pistol.service, left: baton.police, weapon: "service pistol and riot baton", source: "station locker" }
  - { day: 1, right: bow.crossbow, weapon: "tactical crossbow", source: "patrol trunk" }
props:
  - { name: "the service pistol", item: pistol.service }
  - { name: "the extendable baton", item: baton.police }
  - { name: "the police carbine", item: carbine.carbine }
  - { name: "the tactical crossbow", item: bow.crossbow }
building_map:
  - place: "the station yard"
    bar: "THE STATION YARD"
    site: BEL-police
    look: "tarmac yard beside the patrol bay and iron gate"
    layout:
      outdoor: true
      zones:
        - { id: yard, state: held, what: "the fenced patrol yard" }
      marks:
        - { id: bay_door, zone: yard, what: "the patrol bay door" }
        - { id: patrol_spot, zone: yard, what: "the parked patrol car" }
      doors:
        - { id: bay_gate, kind: roller, zones: [yard, outside], state: open }
  - place: "Bellhaven boulevard"
    bar: "BELLHAVEN BOULEVARD"
    site: BEL-road-main
    look: "wet two-lane boulevard past shuttered shops"
  - place: "Ironvale highway"
    bar: "IRONVALE HIGHWAY"
    look: "wide asphalt highway under overcast sky"
  - place: "Aldercrest ring road"
    bar: "ALDERCREST RING ROAD"
    look: "outer ring road lined with trees and guardrails"
parts:
  - { n: 1, title: "Road breakout", days: "0-1", short_title: "Day 0: the car runs the blockade" }
---

### Part 1 · Road breakout

> DAY 0 · 23:10 · THE STATION YARD
% CAST · You (service pistol, baton) · Kit (service pistol) · a police patrol car · total 2
% STAGE · you at bay_door · kit at bay_door

The yard is clear behind the iron gate, and only one patrol car still has keys in the dash. [HOOK]
YOU (flat, to kit): "Get the passenger door. We take the boulevard."
You sprint across the tarmac and climb into the patrol car while Kit jumps into the front seat.
KIT (quick, to you): "Engine's hot. Gate's open ahead."
You shift into drive and pull onto the avenue, tyres spitting rainwater behind you.

> DAY 0 · 23:16 · BELLHAVEN BOULEVARD
% CAST · You (driving a patrol car, service pistol) · Kit (passenger seat, service pistol) · five dead (outside in the lane) · a stalled sedan · total 7

Two blocks past the lights, dead hands start slapping the driver's window glass. [FIGHT] [DANGER]
One grey arm claws through the cracked glass toward your collar, and you fend it back off the sill.
A third body heaves onto the bonnet, slamming flat across the windscreen in front of you. [BEAT]
You stomp the brakes and the bonnet throws it spinning down onto the wet asphalt.
Another rips at Kit's door handle, trying to drag Kit out of the passenger seat, until Kit fires through the window.
You slam the throttle and the patrol car rams straight through two dead on the stripe, crushing them under the bumper and shoving a stalled sedan sideways out of the lane.

> DAY 0 · 23:45 · IRONVALE HIGHWAY
% CAST · You (riding a police motorbike, service pistol, baton) · Rhona (pillion seat, carbine) · three dead (blocking the lane) · total 5

The boulevard stalls behind a pileup, so you switch to a police motorbike with Rhona climbing on the pillion behind you. [WIDE]
YOU (loud, to rhona): "Hold tight, left lane's thin!"
RHONA (hard, to you): "Watch the runner on your right mirror!"
You swerve past a wrecked bus and fire your pistol one-handed from the bike, dropping the runner beside the barrier. [FIGHT]
When a second dead lunges at the handlebars, you swing your baton from the saddle and knock its skull back.
Behind your shoulder, Rhona levels the carbine from the pillion seat and shoots the last one cleanly through the head.

> DAY 1 · 08:15 · ALDERCREST RING ROAD
% CAST · You (standing in the pickup bed, crossbow) · Kit (driving an armored pickup) · Cleo (running alongside on the verge) · two dead (chasing behind) · total 5

By dawn Kit is steering an armored pickup truck along the outer ring road while you brace upright in the open bed. [WIDE]
You crank back the crossbow from the bed and drop the lead chaser before it reaches the tailgate. [FIGHT]
Cleo sprints up beside the moving pickup bed, and Kit reaches back to haul Cleo up over the tailgate as she dives aboard. [BEAT]
CLEO (breathless, to you): "They're right behind the bumper!"
You loose one more bolt past the tailgate, drop the last dead in the lane, then vault cleanly off the truck bed onto the shoulder.

> SCORECARD
The riot police officer file closed.
