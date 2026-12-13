# P0k — physical rehearsal

Run from the project root after [P0j](h3-venue-variants.md). The CLI reads the episode and a generated variant bundle. Only the redirected reports are written.

```powershell
node pipeline/h3/venue-fit.mjs variants pipeline/h3/venue/fit/fixtures/script.json episodes/_venue_hospital/h3/clean/plan.json > variants.json
node pipeline/h3/venue-fit.mjs rehearse pipeline/h3/venue/fit/fixtures/script.json variants.json > rehearsal.json
node --test pipeline/h3/venue/fit/*.test.mjs
```

The [API](../pipeline/h3/venue/fit/rehearse.mjs) accepts `rehearse(requirements, candidates, options)`. Supply P0h output and the array `variants.candidates`. For a specific scene use e.g. `{scenes:{1:{fov:60,aspect:16/9,seconds:50,starts:{you:0}}}}`. Camera field of view is vertical in degrees. Times are seconds. Omit a time budget to measure travel without a proposed cut length.

## Reading the result

- Structural comparison is recomputed. Only checks flagged for rehearsal can change from unknown to pass or fail. Additional movement failures block the scene. Prior positive reports in the input are ignored. The candidate version hashes its actual plan, geometry and blockout.
- Inspect `sites[].candidates[].scenes[].proof`. Each actor route includes `points`, corresponding `times` and total `seconds`. Camera poses expose `pos`, `look`, `fov` and, on a tracking take, `t`. Sightlines record the two actors' foot positions and crossed panes. Camera or visibility failures include the measured issue.
- `rehearsed` means each site has a physically viable candidate, excluding the pending revisit check. A site without such a candidate blocks the rehearsal. `ready` and `selected` still require all mandatory checks, including continuity. The sample has a pending hospital return. Exit 0 means the report was produced and exit 2 indicates invalid input.

## Measurements and limits

All tests use the P0j metre-space blockout, including all floors in one coordinate system. Each route checks foot support and body clearance at intervals of at most 10 cm with a 54 cm standing width. Head clearance is 1.86 m. Speeds are 1.35 m/s on foot, 2.8 m/s for running and 1 m/s on rising or descending segments. The transfer check schedules two travellers two seconds apart unless the script supplies its own routes. Concurrent paths check closest horizontal separation on each shared time interval. Crowd capacity uses standing positions with 85 cm spacing outside these paths.

The gallery test checks eye-to-eye lines in both directions and projects head, foot and shoulder bounds with a Three.js perspective camera. It tests visibility at eye and chest height. The exhibit camera checks all eight corners and the centre for occlusion along a full orbit. Consecutive camera points are spaced at most 30 cm apart. A continuous transfer uses the actor's eye path with a 9 cm camera clearance. This is a first-person geometric rehearsal in one loaded volume. It is not a finished tracking shot or character animation.

The default lens is 60° at 16:9. Measurements use axis-aligned proxy boxes and standing silhouettes. They do not guarantee moving-limb clearance or final render visibility. Recheck after populating the set, keep the proxy and rendered geometry in sync and review important shots visually. Unsupported actions remain unresolved.
