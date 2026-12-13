# P0j — architectural alternatives

Use the [P0h script](h3-venue-requirements.md) and the [P0i comparison](h3-venue-compare.md) to identify gaps. Run the generator from the checkout root. It accepts either an ingested episode or a P0h report. The example reads the local Pilot hospital plan for its real lot and entrance.

```powershell
node pipeline/h3/venue-fit.mjs variants pipeline/h3/venue/fit/fixtures/script.json episodes/_venue_hospital/h3/clean/plan.json
node --test pipeline/h3/venue/fit/*.test.mjs
```

The CLI prints `candidates`, `issues` and the static `comparison` in one JSON document. It never writes to a site. A report can contain rejected sites alongside usable alternatives. The four `test-*` sites use identified 48 × 48 m fixture shells. For a real site always supply the matching plan. A missing shell, timeline conflict, oversize volume or misplaced entrance blocks that alternative.

## Generation and review

[generateVariant(group, options)](../pipeline/h3/venue/fit/variants.mjs) accepts one site group with a base plan, or a measured `shell` and optional `setback` in metres. Only pass `fixture: true` to rehearse an explicitly synthetic site. `generateVariants(report, plans)` handles a collection and isolates failures.

A generated alternative is a new design or an explicit replacement. It preserves the supplied lot and entrance and does not modify or inherit the original rooms. Treat a replacement as a proposal requiring review. Do not use it as an invisible extension of an established set. Every candidate carries a deterministic SHA-256 geometry version, an H3 plan, a scene-to-room mapping, measured inventory and one shared three-dimensional blockout. The direct blockout is the source for simultaneous views across levels.

- The shell fit slides the building along its frontage in 10 cm increments while keeping the street threshold fixed. The plan includes 40 cm total perimeter allowance beyond requested interior width and depth. A failed search calls for design review. Other orientations or irregular floor shapes may still be possible.
- Linked storeys share one circulation strip and support openings, galleries, clear glazed guards, rails, treads and level landings. The glass material uses the H3 window prefab. An optional underground flight has a sliding hatch shown open. The roof pool has coping and a perimeter parapet. Transfer floors expose platform edges and track positions.
- A display gets its own measured volume and a clear path around all sides. The orbit radius fits its bounding sphere inside a 56° field, allowing a small margin for a 60° vertical lens. Test the selected lens again at rehearsal.
- The generated modules cover stacked rectangular spaces. A simultaneous exhibition and stair hall, multiple distinct exhibit sizes, or a roof pool over an open atrium needs a dedicated design. Unknown required dimensions remain unresolved. This pass does not generate finished interiors or claim continuity, visibility, actor timing or camera success.

## Coordinates for staging

All coordinates are metres in the same XYZ frame, with Y up, the ground surface at zero and plan rectangles in XZ. The blockout fields are:

- `prefabs` contains H3 dressing and clear window frames. `rooms` holds bounds by id. `boxes` carries centres `p`, sizes `s`, kinds and optional `transparent` and `walkable` flags. A glass pane still blocks movement. Test its opaque frame independently.
- `routes` contains ordered actor foot positions from the exterior to the entry and from each floor to the next. Join at the shared room anchor. The lower-level path may be reversed to descend. `openings` records removed floor areas. `views` provides proposed foot positions keyed by human floor number for an atrium shot.
- `display`, `pool`, `platforms` and `hatch` appear only when those modules exist. `display.orbitRadius` measures the radius from the exhibit centre. `hatch.closedPosition` describes the alternate panel position. Never traverse a closed cover.
