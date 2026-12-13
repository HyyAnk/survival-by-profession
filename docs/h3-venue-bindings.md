# P0l — local scene and episode continuity

Use one registry for one sequence of episodes. The new commands are opt-in. They leave the existing compiler, approved sets, Atlas, gallery status and episode folders untouched.

## Reproduce the first visit

Run from the checkout root with the [Pilot hospital](h3-venue-pilot.md) plan available. Use an ingested episode or an episode containing explicit scenes. Only the analysis commands accept the intermediate requirements report.

```powershell
$case = "scratchpad/w10-local-example"
New-Item -ItemType Directory -Force -Path $case | Out-Null
$ep = "pipeline/h3/venue/fit/fixtures/script.json"
node pipeline/h3/venue-fit.mjs variants $ep episodes/_venue_hospital/h3/clean/plan.json > "$case/variants.json"
node pipeline/h3/venue-fit.mjs bind $ep "$case/variants.json" "$case/history" > "$case/visits.json"
node pipeline/h3/venue-fit.mjs stage $ep 1 "$case/history" > "$case/lobby.json"
```

The fixture has six visits to five sites. In scene 6 the hospital points back to scene 1. The mall exhibit belongs to scene 2 only. A later episode can use the same site and timeline with a different scene number.

```powershell
node pipeline/h3/venue-fit.mjs bind next-episode.json reuse "$case/history" > "$case/next-visits.json"
node pipeline/h3/venue-fit.mjs stage next-episode.json 11 "$case/history" > "$case/next-lobby.json"
```

For this example, scene 11 in the next episode must actually exist. Use `episode_id: "H3-E992"`, timeline `pilot`, site `ALD-hospital`, room `lobby`, and day 6 or later. Supply the current episode's [P0j bundle](h3-venue-variants.md) instead of `reuse` for any new site or temporary exhibit. Select one candidate for each new site and timeline. A return to an unchanged site needs no new geometry.

## What is checked

- [bindEpisode(directory, episode, candidates = [], options = {})](../pipeline/h3/venue/fit/bindings.mjs) reruns [the physical rehearsal](h3-venue-rehearsal.md) per scene with the supplied rehearsal options. It verifies the candidate's content hash. Any unresolved required check or lack of a usable camera blocks the transaction. Preferred and free items remain visible in the visit report.
- The registry pins the site and timeline to a venue, plan hash and structural version. A display, its render part, collider and inventory entry travel with the visit. Removing it leaves the room unchanged. Other geometry changes require separate review. Doors retain the measured passage state. The preview has fixed lighting and no evolving damage or wear.
- Visits record scene, room, day, predecessor, measured geometry hash, source checks, marks, paths, camera samples and lens. A return needs an earlier visit to the same site and timeline. The episode number and scene order must advance at that site. Known days cannot go backwards. Prefer an explicit room id, especially after a place name changes.
- Identical replays leave the file untouched. Changed scripts, options, supplied candidates and incompatible architecture are rejected. Rebuild a revised sequence in a separate local registry from its first episode. This deliberately preserves earlier evidence.
- The only registry file is `venue-bindings.json` under an explicit subdirectory of workspace `scratchpad` or OS temporary storage. The writer holds an exclusive directory lock while checking the entire episode, then flushes a temporary file and renames it. Readers verify the checksum. A busy writer or damaged file is an error. After an interrupted run, verify no writer remains before removing an abandoned `.lock` directory.

## H3 preview

[loadVisit](../pipeline/h3/venue/fit/bindings.mjs) verifies the script and geometry before returning the recorded visit, plan, geometric facts and blockout. [boundStage(directory, episode, sceneNumber, {camera, seconds})](../pipeline/h3/venue/fit/bound-stage.mjs) returns `world`, `cast`, `scene`, `binding` and `proof`. Write the first three objects as the matching JSON files in an isolated H3 build folder to preview them. The selected room and all storeys share the original coordinates.

The default view is the first successful measured camera. Select another measured camera by kind, such as `wide` for the mall. H3 uses 16:9. Static observers stand at the tested marks, including the upper gallery. The orbit follows every recorded sample. The first-person track uses its measured duration with no duplicate actor in front of the lens. The evidence includes timed routes, but this stage does not animate the cast along them. Validate dressed geometry and finished performances separately before release.

Run `node --test pipeline/h3/venue/fit/*.test.mjs` for regression checks.
