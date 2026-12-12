# H3 cinematic upgrade

## Production target

Preserve the round heads, thin silhouettes, calm camera, charcoal edges, English in-frame text and clean 16:9 frames. Keep the director seekable and the same frame reproducible in separate render workers. Use the control room and gym door in the H3 part trial as visual references. The concept art is a direction for light and materials, never a background plate.

## Implementation and acceptance plan

| Order | Owner and boundary | Work | Acceptance |
| --- | --- | --- | --- |
| G0 | Integration, isolated builds | Copy the trial stage JSON to scratch, record ungraded frames and timing. Protect existing cache, production stages and concurrent edits. | Same times, actors, lens and camera for each A/B pair |
| G1 | Lighting and framing | Resolve scene policy once at mount. Balance fill against local sources by time, weather and power. Keep deliberate cutaways and continue room planes in ordinary wild-wall shots. | Readable faces, legible threat, no lawn at the corridor edge, no light from a disabled alarm |
| G2 | Materials | Shape the light on the existing rig, distinguish cloth, painted metal, glass and flooring. Keep the rig, motion and cast contracts. | Compare dark clothing against dark walls and inspect close views through glass |
| G3 | Composition | Reuse depth, normal and linear HDR color from the ink pass for local shading, highlight spread, distance and grading. Retain independent legacy ink and cine paths. | No new fullscreen render targets, no time noise, masked water and sky retain correct outlines |
| G4 | Location detail | Use existing placements and material semantics. Keep authored changes, camera filtering and room identity independent. | No extra collisions, floating clutter or alterations to canon sets |
| G5 | Time | Derive wear from story day and place state, keep explicit events reversible by seeking and disableable. | Same day and seed reproduce, earlier day recovers, day zero stays clean |
| G6 | Review | Run focused tests, rebuild, check HyperFrames, inspect actual GPU outputs, reverse seek, compare timing on the same device and sample moving shots. | No shader errors, no new full-scene passes, no silent replacement of an explicit look. Record measured results and limitations |

Work on independent G1, G2 and G4–G5 modules can overlap. Integrate the shared director only once and repeat the affected checks after a correction. Use the GPU guard for one job at a time. Validate representative stages before wider production. Never invalidate or render an entire finished episode as part of the look test.

## Operation

The normal H3 build copies these modules into the composition. Rebuild a stage to use the new rendering path. Recompile from the episode to apply age to dressing. Previously rendered MP4s and hand-authored stage files stay in place. A global engine change can affect every block, so do not ignore the global cache change when producing a new film.

| Input | Result |
| --- | --- |
| Standard S3 lighting preset and no explicit mode | Film, including on a rebuilt trial stage |
| `world.look.mode = "film"` | Force Film on any stage, including a standalone test |
| `world.look.mode = "ink"` or compiler `--no-film` | Legacy ink, materials and cutaways. Add `--no-aging` when comparing against the original dressing |
| `world.look.mode = "cine"` | Existing standalone cinematic composer and its own settings |
| No recognized lighting preset and no explicit mode | Existing ink route |
| `world.look.extendSet = false` or `shot.cut.extendSet = false` | Keep the original edges of an intentional cutaway |
| `--no-aging` or `aging: false` in a place state | Preserve authored changes only |

The production presets are `interiorNight`, `interiorDusk`, `fluorescent`, `outdoorNight`, `overcastDusk` and `overcastDay`. An example explicit world override follows. Omit exposure for sky-driven outdoor exposure. Use `false` to turn off either AO or bloom.

```json
{
  "look": {
    "mode": "film",
    "exposure": 1.12,
    "ao": { "intensity": 0.36 },
    "bloom": { "strength": 0.15 },
    "vignette": 0.39,
    "extendSet": true
  }
}
```

The build validator checks exposure 0–3, AO intensity 0–0.8, bloom strength 0–0.6 and vignette 0–0.9. The lower-cost shader estimates creases from paired depth samples and spreads very bright highlights within a small radius. It has no temporal history or extra scene pass. Outdoor color uses the same hour and weather interpolation as the sky. Existing sky reflections and weather remain in charge of the street.

For a low single-room camera outside one wall, the visible floor and ceiling are continued, preserving their UV phase. Grass blades are hidden on that shot and camera visibility is recalculated on the next seek. The compiler tags an automatically omitted studio front as `rooms[id].studioFront`. For a reverse angle the cutter uses an inward-facing panel with the back wall material. This requires recompilation. Explicit openings, shared walls, building plans and high layout shots stay open as authored. This does not move actors or solve an existing blocked shot.

## Place continuity

Use the existing `<episode>/h3/sets/<site>__<place>.state.json` file. The optional timeline is evaluated against the scene day. Removes reference pool IDs or IDs of earlier additions. Keyed additions replace earlier additions of the same ID. Same-day events follow file order. An earlier scene re-evaluates from the start. Automatic patina only affects eligible generated surfaces and existing paper and wear decals. Structural changes and story events must be authored.

```json
{
  "timeline": [
    { "day": 7, "add": [{ "id": "late_notice", "type": "dressing", "parts": [
      { "k": "decal", "t": "paper", "p": [1, 0.012, 2], "s": [0.21, 0.297] }
    ] }] },
    { "day": 15, "remove": ["late_notice"] }
  ]
}
```

## Verification record · 2026-12-12

- `node --test pipeline/h3/film-look.test.mjs pipeline/h3/character-material.test.mjs pipeline/h3/cutaway-extension.test.mjs pipeline/h3/compile/dressing-age.test.mjs` passed 21 tests. These cover sky keyframes, camera changes, studio reverse angles, disabled alarms, fallback rendering, shaded rig and crowd tiers, age, authored state, invalid inputs and reverse seeks.
- S3 compiled H3-E902 into separate scratch trees with defaults and with `--no-film --no-aging`, both using `--sets-local --no-plan --no-draft`. Both report four places, six fixture gaps and 59 s of existing fight stubs. The isolated Day 60 control-room run changed 9 surfaces, 48 marks and 28 paper decals while preserving 93 base and 14 near details. No canon set or episode was replaced.
- The 15 s gym and 44 s control trial compositions passed `node pipeline/h3/build.mjs <stage>` including the pinned HyperFrames check. The gym camera gate still reports nine advisory occlusions. The outdoor test includes rain, night and snow.
- All four S3 stages passed `node pipeline/h3/validate.mjs <stage>`. The locker room retains an existing high-angle rhythm advisory. The separately compiled 43.765 s control room passed the build check after the reverse-angle correction. `node pipeline/h3/snapshot.mjs <stage> --at 0.05,1,8,30,38,1.001` confirmed the 30 s close shot is now enclosed and the 8 s overhead shot stays open. HyperFrames 0.8.156 occasionally returned a black 3D layer on the first requested timestamp. Include a warm-up sample before inspecting any time of interest. The comparison uses a ready-checked browser canvas and was also decoded with FFmpeg.
- `scratchpad/h3-film-review/H3-Film-AB.mp4` is a silent comparison. After a 3 s still, the upper panels play two 8 s segments captured from actual stage canvases. Lower panels show fixed crops at the labelled times. The source is `_h3_part_trial`, with no changes to the animation. FFprobe verified 1920 × 1080, 30 fps, 570 frames, 19 s.
- Median of 30 warmed, synchronized WebGL frames at 1920 × 1080 on one RTX 3050 using Chrome/ANGLE. Gym at 5.3 s measured 65.15 ms for ink and 67.55 ms for Film. Control at 30 s measured 29.95 ms for ink and 29.60 ms for Film. These short samples include GPU readback and exclude final video encoding. They are not an episode throughput estimate. On returning to the same frame after other shots the maximum per-channel change was 1/255 for gym and zero for control and street.
