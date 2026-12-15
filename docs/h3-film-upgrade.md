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
| `world.look.irradianceProbes = false` | Skip the indoor probe bake and shader while keeping the other Film lighting effects |
| `world.look.portalGI = false` | Keep local room probes and disable illumination from adjacent rooms |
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

## V3.3A · Room geometry cache for indirect lighting

Both `buildH3Episode` and `buildH3MultiEpisode` prepare the Film interiors present in each validated stage. This pass caches geometry for the next lighting pass. It does not bake irradiance, change the current Film bounce or add a browser render pass. Exterior-only, ink, cine and empty stages skip it. The standalone venue viewer does not need the cache.

- S3 writes `world.giLocation` (world and site, with lot or place as a fallback). When the aging pass supplies a tint, it also records `ageTint` on that prefab. An identical generated tint is ignored for static paint identity. A subsequent repaint still counts. Older stages work from available location metadata and their current colors. Recompile after editing a plan, then build again. Packaging reads the current compiled stage, never a live editor session.
- `pipeline/h3/gi/geometry.mjs` clips wall, floor and ceiling faces to room bounds in stage metres, subtracts door and window rectangles and stores the remaining rectangles and areas. It records glazing, fixed lamp positions, structural parts, boards, voids and large venue component bounds (height ≥ 1.2 m and horizontal span ≥ 0.6 m). The current model supports axis-aligned room boxes on the active floor. Distant city geometry, moving leaves, small props and animated transforms are outside this preparation pass.
- `pipeline/h3/gi/cache.mjs` hashes the version, location, floor, city transform and static inputs, including the contents of referenced staged shell textures. The final key includes local signatures of direct neighbours across openings or incomplete partitions. A closed animated door may reopen during a shot, so its potential connection stays live. Full walls stop propagation. This is a one-hop invalidation policy for the staged rooms, with no cross-floor or full-city light transport. Revisit that radius and bump the schema before baking paths with a larger reach.
- Keys are content addresses. Switching time, weather, power, actors or camera reuses entries when the static inputs stay equal. Restoring a previous floor plan can reuse its original entries. Concurrent producers write separate temporary files and publish by rename. Failed validation triggers local regeneration. Storage errors are reported and leave the current lighting available.
- Cache files live in `scratchpad/h3-gi/v1/` beneath the checkout. Build callers may supply `giCacheDir` for an isolated or shared directory. Older entries remain available until that disposable directory is cleared. Nothing under it is required for playback. Diagnostics stay out of the hashed video package. Both build calls return `gi` with per-room status (`miss`, `hit`, `repaired`, `fallback`), grouped by place on multi-stage builds. The log prints totals at `[STEP:GI]`.
- Run `node --test pipeline/h3/gi/*.test.mjs`. For an integration check, build the same stage twice, change a window in a scratch copy and compare the room keys. The ALD-police washroom test reused the hall and washroom from clear 08:00 to a rainy 22:00 blackout. A 10 cm window width edit changed the washroom signature and both keys. Restoring the original stage reused both records.

## V3.3B · One diffuse bounce for Film interiors

Recompile changed buildings, then run the normal single-stage or multi-place build. `pipeline/h3/gi/stage.mjs` uses the prepared geometry above. It writes `bakedGi` only into the packaged copy of each world that has a valid, lit volume. A standalone viewer or older stage without this data continues to use its previous lighting. Setting `world.look.irradianceProbes`, `lightingV2` or `lightingV2.bounce` to false skips probes. Exterior, ink and cine stages stay on their own paths.

- The CPU samples clear exterior panes and fixed fluorescent strips or corridor lamps. It tests visibility from each source to the cut wall, floor and ceiling patches, then from each lit patch to the grid. Static boards, internal partitions and large component bounds can intercept these paths. Animated props, opening a door during a shot and transport between rooms are outside this bake.
- The returning colour uses the authored paint multiplied by a linear RGB estimate from an 8 × 8 area reduction of the staged texture. Cold builds use the existing FFmpeg installation, once per distinct texture per build. Automatic aging stays in the live material. Changes to paint or texture bytes invalidate the affected keys. Cache and decode failures produce a diagnostic and leave existing lighting available. Probe records live under `scratchpad/h3-gi/probes-v1/`, including empty results. Each room reports `probeStatus` and `probes` alongside the geometry diagnostics. Bump `PROBE_VERSION` for changes to the bake, encoding or interpretation.
- Each cell stores two six-direction RGB fields in 36 bytes. Daylight follows the sampled sky elevation and dimming. Blackout disables only the electrical field. Switching a single fixture off while the building has power changes the bake key. At static night with no power the renderer skips the atlas. No time, hit counters or local paths enter the baked payload.
- The Film composite uses its existing depth and normals, one filtered 3D texture and three taps per active field. It evaluates the return on solid surfaces, including moving actors. It estimates receiver reflectance from the lit colour and limits the return on highlights. The grid targets 0.85 m spacing, capped at 20 × 5 × 20 cells per room. Each room samples its own band, clamped to its cell centres. Small dividers within one room may soften at this spacing. The atlas supports 24 lit rooms per stage in stable room order. Excess rooms keep existing lighting and produce a warning.
- Check with `node --test pipeline/h3/gi/*.test.mjs` and compare the same Film camera with probes on and off. The ALD-police two-room fixture has 765 cells. Its warm and cold payloads match. A 10 cm window edit rebuilds both connected rooms. Test daylight, night, blackout and a reverse seek after switching places.

## V3.3C · Light through moving interior doors

Film builds with local probes now include transfer between adjacent rooms by default. Rebuild from the compiled stage to pick it up. For an A/B check set `world.look.portalGI = false` in a scratch copy. Older packages without the optional `bakedGi.transfers` data retain their local lighting. No new animation track or story syntax is required.

- `pipeline/h3/gi/transfers.mjs` matches the same door and wall cut on opposite sides of two room boxes. It clips the shared aperture and evaluates both directions separately. Each sample receives sky and lamp energy from the source room, including its diffuse surface return. Visibility is tested before and after the threshold. The receiver can have no local lights. Transfer stops there so light cannot feed back or propagate through a second room.
- `scratchpad/h3-gi/transfers-v1/` stores versioned fields per direction. Keys include both local signatures, the source exclusions and the shared cut. Lighting tracks, camera and door poses stay out of those keys. Cold builds reuse the same lit patches as V3.3B. Missing or damaged records rebuild independently. Each room's `transfers` diagnostics include door, source room and cache result. Bump `TRANSFER_VERSION` when changing the transfer model.
- The director supplies the final hinge angles or shutter travel after animation, including venue events, legacy opening tracks and crowd breaks. The camera hiding a wall is not an opening. `probe-transfers.js` recomputes affected room bands from their original values in linear light when the projected opening changes by a quantized step. An updated atlas is uploaded once per changed frame. Fixed openings require no subsequent uploads. Seeking restores the same values without integrating previous frames.
- Sky and mains remain independent and use the existing Film controls. At night the sky term vanishes. During blackout or emergency operation the regular electrical term is suppressed. Emergency beacons and local moving lights keep their existing rendering. The current stage sets grid power. Weather can change during playback via sky keys.
- The opening scales an area approximation. It does not ray-trace the exact swinging leaf, transmit through the glass of a closed door or model light between storeys. Only shared hinged, double and roller doors participate. Off-set exits and exterior windows keep the earlier lighting paths. Up to 48 directional fields fit the stage budget, subject to the existing 24-room limit. Additional links warn and retain local lighting.
- Verify with `node --test pipeline/h3/gi/*.test.mjs` and identical-camera renders of a door opening then closing, including a rainy sky transition, a blackout and reverse seeks.

## Verification record · 2026-12-12

- `node --test pipeline/h3/film-look.test.mjs pipeline/h3/character-material.test.mjs pipeline/h3/cutaway-extension.test.mjs pipeline/h3/compile/dressing-age.test.mjs` passed 21 tests. These cover sky keyframes, camera changes, studio reverse angles, disabled alarms, fallback rendering, shaded rig and crowd tiers, age, authored state, invalid inputs and reverse seeks.
- S3 compiled H3-E902 into separate scratch trees with defaults and with `--no-film --no-aging`, both using `--sets-local --no-plan --no-draft`. Both report four places, six fixture gaps and 59 s of existing fight stubs. The isolated Day 60 control-room run changed 9 surfaces, 48 marks and 28 paper decals while preserving 93 base and 14 near details. No canon set or episode was replaced.
- The 15 s gym and 44 s control trial compositions passed `node pipeline/h3/build.mjs <stage>` including the pinned HyperFrames check. The gym camera gate still reports nine advisory occlusions. The outdoor test includes rain, night and snow.
- All four S3 stages passed `node pipeline/h3/validate.mjs <stage>`. The locker room retains an existing high-angle rhythm advisory. The separately compiled 43.765 s control room passed the build check after the reverse-angle correction. `node pipeline/h3/snapshot.mjs <stage> --at 0.05,1,8,30,38,1.001` confirmed the 30 s close shot is now enclosed and the 8 s overhead shot stays open. HyperFrames 0.8.156 occasionally returned a black 3D layer on the first requested timestamp. Include a warm-up sample before inspecting any time of interest. The comparison uses a ready-checked browser canvas and was also decoded with FFmpeg.
- `scratchpad/h3-film-review/H3-Film-AB.mp4` is a silent comparison. After a 3 s still, the upper panels play two 8 s segments captured from actual stage canvases. Lower panels show fixed crops at the labelled times. The source is `_h3_part_trial`, with no changes to the animation. FFprobe verified 1920 × 1080, 30 fps, 570 frames, 19 s.
- Median of 30 warmed, synchronized WebGL frames at 1920 × 1080 on one RTX 3050 using Chrome/ANGLE. Gym at 5.3 s measured 65.15 ms for ink and 67.55 ms for Film. Control at 30 s measured 29.95 ms for ink and 29.60 ms for Film. These short samples include GPU readback and exclude final video encoding. They are not an episode throughput estimate. On returning to the same frame after other shots the maximum per-channel change was 1/255 for gym and zero for control and street.
