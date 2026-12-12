# W10 venue platform verification

Local integration on 2026-12-12, through `codex/venues-p0g`. The passes were checked in sequence.
The owner session controls integration and release of the platform flags. No unit has been approved.

| Pass | Evidence |
|---|---|
| P0 | 224 catalog entries, 49 missing floor dependencies corrected, 82 deterministic test shells, 42 entries that require only P0a |
| P0a | Police compatibility fixture, saved plan reuse, compiler and room pool comparisons on the four pilot locations |
| P0b | 144 layout combinations, 87 stage checks, stacked floors, circulation, atrium, mezzanine and yard |
| P0c | Real lot BEL-FIN-0381, underground and vessel tests including eight decks, inverse transforms and reverse seeks |
| P0d | 29 component kinds, 348 variant checks, scaled geometry and anchors |
| P0e | 144 round trips, seven rendered interaction scenes including reverse seeks |
| P0f | 600 environment combinations, predecessor checks and 20 camera views across five states |
| P0g | Catalog, 15 room endpoints, fallback worker, mobile and desktop viewer, recovery, stale decisions and five-state approval with temporary fixtures |

## Repeatable checks

From the integrated checkout, with project dependencies and the city layout available, run

```powershell
node pipeline/h3/venue-board.mjs
node --test pipeline/atlas/venue-gallery/*.test.mjs pipeline/h3/venue/*.test.mjs pipeline/h3/compile/dressing-age.test.mjs pipeline/h3/compile/interior-detail.test.mjs pipeline/h3/cutaway-extension.test.mjs
node pipeline/h3/venue-check.mjs police_station
node pipeline/atlas/item-gallery.mjs --port 4321
```

The combined automated suite passed 58 of 58 tests. Six additional comparisons on the original police mass
and seed passed, including a byte-for-byte check that an existing canon plan stayed untouched. The earlier
and integrated H3-E903 compiles matched in all 15 stage and set JSON files after excluding creation timestamps.

For H3-E900 the final comparison matched 21 of 22 files. The only differences were three generated
`speech[].visemes` strings in `s01_custody_suite/scene.json`. The narration WAV and speech modules matched
by SHA-256. Twelve calls to the same dialogue timer with the same audio and lines produced seven distinct
combinations of viseme tracks. All scene geometry, camera, dressing and layout data matched. This variation
remains in the existing speech generation path.

## Police compatibility fixture

The clean run used BEL-police and built 15 rooms with 60 captures, a plan and four contact sheets. It exited
with code 1 and 133 findings. Review 112 near-coplanar pairs, 10 bare wall runs, 7 crowd clearance findings
and 4 room vocabulary findings in `episodes/_venue_police_station/h3/clean/report.json`. These are gate
findings and require visual review. The fixture has one of two planned floors. The other four states received
preview coverage only. Keep it in `review` until a separately assigned unit pass meets the film-set standard.

See [the implementation guide](h3-venue-sets.md) for scene boundaries, continuity and review instructions.
The gallery shows a single frame. Use the scene player for action timing and the checker sheets for authored
dressing changes. A floor transfer ends the current actor track. Continue in the destination stage.
