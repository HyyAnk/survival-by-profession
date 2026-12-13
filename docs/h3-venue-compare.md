# P0i — compare scripts with real plans

Run the comparison after [extracting requirements](h3-venue-requirements.md). The command also accepts a raw episode instead of the extracted report.

```powershell
node pipeline/h3/venue-fit.mjs compare pipeline/h3/venue/fit/fixtures/script.json episodes/_venue_hospital/h3/clean/plan.json
node --test pipeline/h3/venue/fit/*.test.mjs
```

Supply one or more plain H3 plans, saved plan wrappers or candidate JSON files. The CLI prints a report to stdout and progress to stderr. Exit 0 means a report was produced. Use `ready` and each site's `selected` id to distinguish a fit from unresolved requirements. Invalid input exits 2. The command never writes a plan, edits a template or approves a venue.

The Pilot hospital example passes five levels and the room name. Its 12 × 8 m lobby fails the sample's 18 × 14 m minimum. The separate stairs and garden cannot establish a shared indoor volume. The other sites have no candidate in this invocation.

## Candidate API

[compareRequirements(report, candidates)](../pipeline/h3/venue/fit/compare.mjs) accepts the P0h version 1 report. Each candidate needs a unique string `id` and an H3 `plan` with `site`, `floors`, room rectangles and named links. A room must be accessible from an exterior door. The direct `compareCandidate(group, candidate)` API compares one P0h group and one candidate.

Optional candidate fields are:

- `timeline` restricts the candidate to one timeline. An unspecified timeline permits a reusable design. A site mismatch cannot cause an automatic relocation.
- `resolution` is `reuse`, `refurnish`, `variant` or `bespoke`. Candidates with all required checks passed rank by lowest intervention cost, then most preferred checks passed and finally id. Free constraints never affect the ranking.
- `sceneRooms` maps a scene number to a room id. An explicit script room takes priority. Without an id, only an exact and unambiguous place or room reference can bind.
- `geometry` maps room ids to the measured inventory of that candidate. Supported fields are `clearHeight` in metres, `props` as an array of identifiers, `obstacles` as an array of `{rect:[left,back,right,front],movable?:boolean}` in absolute plan coordinates, and structural flags `glazedGallery`, `visibleStairs`, `hiddenBasement`, `rooftopPool`, `interchange`. A missing obstacle list indicates an incomplete survey. Use an empty array only for a surveyed clear floor. Do not include the display itself as an obstacle to its own placement.

The display test searches axis-aligned placement options including the specified clear route on all four sides. A 12 × 8 m display and 2 m circulation require 16 × 12 m before accounting for camera setback. Nominal vertical extent comes from the floor spacing and shared levels. Provide measured clear height when fixtures intrude. A multi-storey volume needs a base room of kind `atrium` and consecutive aligned rooms of kind `gallery` referencing the base through `atrium`. A vertical connection uses the H3 aligned landing rectangles, adjacent floors and a positive rise.

## Reading evidence

Read `sites[].candidates[].scenes[].checks[]` for requirement id, source line, priority, status, evidence and resolution. Binding, entrance, identity, building and script findings are separate required checks. Missing candidates are listed under site issues. Unresolved places stay in the top-level issues. Only an affected scene or a shared structural fault blocks a scene.

`pass` for a static measurement does not certify actor clearance or framing. A connected route or shared volume still needs physical rehearsal. Only unknown checks marked `rehearsal:true` are eligible for independent P0k verification. Revisit evidence requires a timeline predecessor. Script unknowns, failed dimensions and malformed geometry cannot be promoted by a camera test. The comparison accepts no user-provided shot verdict.
