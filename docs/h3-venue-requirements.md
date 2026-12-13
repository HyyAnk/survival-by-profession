# P0h — venue requirements

Run from the project root before choosing a set or recording a plan.

```powershell
node pipeline/h3/venue-fit.mjs pipeline/h3/venue/fit/fixtures/script.json
node --test pipeline/h3/venue/fit/requirements.test.mjs
```

The command reads one ingested episode, sends JSON to stdout and progress to stderr. It does not write to the atlas, episodes, gallery or review queue. Exit code 0 means the report was generated. Check both top-level and site issues. Invalid input exits with code 2.

## Author input

Use `front.building_map` entries with `place`, optional `bar`, a physical `site` and optional `timeline`, `venueId`, `roomId`, `look` and `requirements`. Entries must match the Situation Bar. A physical site and timeline can have several room entries. The default timeline is `front.timeline` or `main`. An author may also attach requirements to an individual bar. Use this for a temporary display or a specific camera move.

```json
{
  "place": "Hospital",
  "site": "ALD-hospital",
  "venueId": "hospital",
  "roomId": "lobby",
  "requirements": [
    {"kind":"atrium","value":true},
    {"kind":"span","value":3},
    {"kind":"sightline","value":{"from":1,"to":3}},
    {"kind":"route","value":{"actor":"you","from":"lobby","to":"gallery_2","via":"stairs"}},
    {"kind":"camera","value":"wide","priority":"preferred"}
  ]
}
```

| Kind | Value |
|---|---|
| floors, span, crowd | Positive integer minimum. Span counts levels in a shared volume. |
| clearance, clearHeight | Positive metres. Clearance is the route width on each side. |
| roomSize, display | Positive width and depth in metres, plus height when known. |
| room, prop, action | A non-empty name or identifier. |
| atrium, glazedGallery, visibleStairs, hiddenBasement, rooftopPool, interchange, clearSpan, continuous, revisit | Boolean. Use explicit false for a prohibition. |
| route | Named from and to with optional via and actor. |
| sightline | Positive from and to floor numbers. Ground is 1. |
| camera | wide, track, orbit, high or reverse. |

Priority defaults to `required`. Use `preferred` for negotiable choices and `free` for creative latitude. Preserve unknown dimensions until the script or a staging measurement supplies them. The [fixture](../pipeline/h3/venue/fit/fixtures/script.json) is an isolated illustration. Its dimensions are examples.

## Report and limits

[extractRequirements](../pipeline/h3/venue/fit/requirements.mjs) accepts ordinary H3 `episode_id`, `front`, `lines` and `h3.stage` or a prepared `scenes` array with unique integer `n`, `bar`, `cast` and `lines`. A prepared scene can specify site, place, roomId, venueId, timeline and requirements directly. Cut and recap material is skipped. A stage path joins the same actor's at/from and to references.

The version 1 report contains `episode`, `sites` and `issues`. Each group contains site, timeline, venueId, scenes, requirements and issues. Every requirement carries an id, kind, value, priority and source with scene number, line id when available, field and original text. Missing or ambiguous sites keep the scene's findings under top-level issues. Incompatible required architectural flags or venue ids produce conflicts. A different timeline is isolated.

English and Vietnamese cues cover the Pilot examples and common stage and camera phrases. They are intentionally bounded. Unsupported prose can yield no requirements. Negated architectural phrases are flagged for interpretation. Vague display and hall sizes or an unclear gallery sight line require clarification. Review the extracted list and add explicit requirements for unrecognised actions, camera directions, renovations and relative references. Extraction alone cannot certify that any design fits.
