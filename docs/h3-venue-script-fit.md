# H3 venue selection from the script

Use this workflow before committing a new location to a story. `node pipeline/h3/venue-fit.mjs --help` lists the commands. They are opt-in and independent of production routing and owner approvals.

| Phase | Input and decision | Output |
|---|---|---|
| [P0h](h3-venue-requirements.md) | Read H3 scenes and explicit requirements | Site groups by timeline with source lines, priorities and gaps |
| [P0i](h3-venue-compare.md) | Compare against plans and measured inventories | Per-scene fit, required changes and unresolved shots |
| [P0j](h3-venue-variants.md) | For unmet needs, generate a separate option on a matching shell | Versioned blockout, geometry, routes and camera space |
| [P0k](h3-venue-rehearsal.md) | Measure movement, sight lines and framing in the blockout | Timed paths, camera poses and unresolved visits |
| [P0l](h3-venue-bindings.md) | Recheck the selected geometry, bind rooms and resolve earlier visits | Local version registry and buildable H3 stage data |
| [Pilot 2](h3-venue-pilot2.md) | Run the six acceptance cases and six deliberately invalid variations | Measured H3 previews, contact sheet and cross-episode continuity report |

Run `node pipeline/h3/venue-pilot2.mjs` to reproduce the full rehearsal. It writes to a fresh directory under `scratchpad/w10-pilot2/`. Open `contact.jpg` for a visual overview and `report.json` for the measurements and rejection reasons.

The comparison keeps unrelated scenes visible even if another scene fails. Binding an episode is atomic and requires all mandatory checks to pass. The current generator proposes a standalone alternative. A replacement of an existing wing still needs design review and integration with any rooms that must be retained. Author requirements outside the bilingual recognizer's vocabulary explicitly. A geometric rehearsal covers standing clearance and framing. Verify the final performance again with the actual dressing, light, cast and movement.

## Decision to make before scaling up

Keep a catalogue of the 224 story locations. Build reusable rooms, circulation elements and dressing for recurring needs. Defer expensive combinations and unusual architectural features until a script needs them. A venue type can offer several arrangements. A particular filmed location has one versioned layout in a given timeline.

The first acceptance cases cover a hospital visit and a mall display scene. Avoid adding a speculative large variant to every catalogue entry.

## What exists

- [Scene compilation](../pipeline/h3/compile-scene.mjs) honours an explicit script layout before looking up a venue. It can request a particular venue with `venueId`. Keep both entry points.
- [Building plans](../pipeline/h3/compile/building-plan.mjs) match rooms by words in the place, scene heading and look. The code can also select an explicit room by id. The saved plan can be replaced when its signature changes. Run candidate evaluation in memory before calling that write path.
- [Storey geometry](../pipeline/h3/venue/vertical-geometry.mjs) supports floor openings and gallery edges. Adjacent floor edges do not imply a fully populated upper floor, a glass wall, a walkable connection or a clear shot between two actors.
- The [Pilot hospital](../pipeline/h3/compile/venues/hospital.mjs) has a 12 × 8 m lobby, a garden courtyard and separate circulation cores. None establishes a shared indoor volume with visible stairs and glazed galleries.

## Design workflow

1. **Read all scenes at the site together.** Group by story timeline and physical site, preserving scene ids and the original lines that justify each requirement. Include return visits, dialogue, blocking and camera instructions. Detect incompatible uses before planning shots. Distinguish a later renovation from a contradiction.
2. **Describe the action in measurable terms.** Use hard requirements for plot, access, dimensions, sight lines and continuity. Rank preferences such as finish and colour only among feasible candidates. Keep an unspecified dimension unknown. Derive a minimum from cast, prop and lens constraints where possible. Ask for direction only if a consequential ambiguity survives a rough staging test.
3. **Evaluate candidates without writes.** Start with the frozen site plan if one exists. Otherwise try the existing design, then changes to movable props, then an architectural variant assembled from modules, then a dedicated set. Test the lot, exterior doors, level heights, columns and occupied space. An incompatible lot needs another site or a separately approved exterior change. No automatic site swap.
4. **Block the scene in simple geometry.** Place the actual cast, props and camera with a defined lens. Check every required path, including simultaneous motion, stairs and doors. Test sight lines with the relevant glazing, railings, floor slabs and columns. Inspect the actual framed silhouette and headroom. A required continuous shot must work in one loaded scene. A cut between floors is acceptable only when the script permits one.
5. **Bind the result.** Record the site, timeline, venue and version, plan hash, selected rooms, marked positions and camera tests. Feed those explicit room ids to the compiler. Reuse the binding across scenes and episodes. Keep doors, lights, wear and temporary displays in the visit state. Preserve established geometry. Allow an extension in previously unseen space only after checking earlier views and routes.
6. **Report gaps before dressing.** For every scene show each hard requirement, the evidence, a pass, failure or unknown, and the smallest change that would resolve the gap. An unknown cannot pass. Block only the affected location and dependent shots. Continue independent scenes. A script change invalidates affected bindings and dependent shots. Repeat the checks on the dressed result before release.

## Two acceptance examples

| Script action | Required evidence | Smallest appropriate response |
|---|---|---|
| A visitor in the lobby spots a person behind glass two levels above, then follows them up the visible stairs | Both actors visible in the same shot, clear line across the opening, stairs physically connected to the correct gallery, verified reverse view and travel time | Reuse the hospital wards. Replace the entrance wing with a shared multi-storey lobby, stairs and glazed galleries. Check it against the selected lot. A courtyard called “atrium” fails. |
| A camera circles a large exhibition model in a supermarket hall, then frames the whole display | Model envelope including base and highest point, clear height below lights, uninterrupted camera and actor paths around the display, sufficient lens setback and no columns through the object | Move shelving if the volume works. If headroom or columns fail, use a high, clear-span hall or another compatible site. Keep the display as an event-specific prop. |

For example, a 12 × 8 m model with a 2 m clear route all around consumes at least 16 × 12 m before allowing for camera setback, spectators or columns. These numbers illustrate the calculation and are not defaults.

## Acceptance criteria before a production rollout

- Begin with a read-only comparison report for the two examples and a control scene that already fits the small lobby. Reuse the current plan, geometry and camera checks. Keep scripts without new requirements on the existing path.
- Add explicit room binding and a no-write preview of alternative layouts. Use separate identities for the two entrance designs. Preserve previously approved sites even when the default design changes.
- Add a simultaneous multi-floor staging test before accepting the hospital variant. Confirm a failed sight line, blocked stair, too-low ceiling, insufficient camera setback and an edit to a locked site all produce actionable failures.
- Start detailed construction only after these tests pass. Measure reuse, unresolved requirements and rework on the first scripts before deciding how many more complete sets to prebuild.
