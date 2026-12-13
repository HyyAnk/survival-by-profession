# W10 Pilot review

Start the gallery with `node pipeline/atlas/item-gallery.mjs --port 4321` and open [the six Pilot sets](http://127.0.0.1:4321/venues/pilot). The review reads the modules and evidence in the checkout serving the gallery. A direct link ending in `#pilot/hospital` opens that unit.

| Unit | Site checked | Levels | Rooms and outdoor areas | Initial room |
|---|---|---:|---:|---|
| police_station | BEL-police | 2 | 33 | lobby |
| pharmacy | test-pharmacy | 1 | 6 | sales |
| cafe | test-cafe | 1 | 5 | coffeehouse |
| detached_house | test-detached_house | 3 including basement | 17 | living |
| hospital | ALD-hospital | 5 including roof | 53 | lobby |
| gas_station | test-gas_station | 1 | 7 | forecourt |

The 121 spaces have 605 room and state combinations. Four frames per combination give 2,420 views. The five states are `clean`, `abandoned`, `looted`, `barricaded` and `overrun`. Approval remains an owner decision after platform release and visual review.

## Scope and site fit

- The police checker selects v2. Ordinary episodes retain the v1 layout, dressing and cache signature from `_police_station_v1.mjs` until the replacement is approved.
- The hospital follows the W5 lot ALD-N20-1444. Its five levels include a roof transfer deck. Test every other lot for fit before reuse. The lobby, garden and stair core are distinct spaces.
- The four `test-` entries use deterministic fixture shells. **Lô thử** identifies them in the viewer. The absence of a surrounding street in a fixture is expected. Verify the entrance, street, windows and exterior sight lines on a built city lot before production. The gallery focuses on the set. Use the checker frames for the full exterior context.
- The [script fit workflow](h3-venue-script-fit.md) tests separate blockouts for a multi-storey hospital lobby and a large mall display. Neither special arrangement is part of this Pilot.

## Reproduce the checks

Use the project Node dependencies, Python with Pillow and Playwright, Chrome or Chromium, and the built BEL and ALD layouts. From the checkout root run these checks.

```powershell
node --test pipeline/atlas/venue-gallery/*.test.mjs pipeline/h3/venue/*.test.mjs pipeline/h3/compile/*.test.mjs pipeline/h3/cutaway-extension.test.mjs
python -X utf8 pipeline/h3/venue/test_sheets.py
node pipeline/h3/venue-board.mjs
node pipeline/h3/venue/pilot-walkthrough.mjs
```

For each unit run `node pipeline/h3/venue-check.mjs <id> --state <state>` for all five states. Keep the same site throughout. Use `--site BEL-police` and `--site ALD-hospital` for the mapped sites. Omit the site argument for fixtures and confirm the resolved site in each report. A room subset replaces a full report, so always finish with full runs. Run one state at a time per unit.

Evidence lives under `episodes/_venue_<id>/h3/<state>/` in the local checkout. Read `report.json`, the floor plans (`plan.png`, `plan-level-*.png`), `sheet-*.jpg` and the original `stages/<room>/view-*.jpg` frames at 1, 3, 5 and 7 seconds. An isolated gallery preview does not count as evidence. Review every angle for obstructed shots, detail and sight lines. Refresh affected evidence after changing shared geometry or cameras even when a unit hash is unchanged.

## Linked scene rehearsal

The walkthrough builds two isolated H3 test stages under `scratchpad/w10-pilot/walkthrough/stages/`. The actor opens the storm door, enters the hall, turns on a light, climbs to the landing and operates the upper switch. The cut to the landing inherits door and light state through an explicit predecessor. Both stages run camera checks. This tests a cut between floors. It does not establish that two floors can be staged simultaneously in one shot.

The local review copy includes `pilot-walkthrough.mp4` and `contact.jpg` in the walkthrough folder. The Node command rebuilds the H3 stages. The local video and checker images are generated artifacts outside Git.
