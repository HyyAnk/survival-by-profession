# H3 Wave 8 — water, vehicles and parachutes

## Delivery plan

| Order | Work and dependencies | Acceptance |
|---|---|---|
| P0 | Reuse H3 tracks, joint masks and IK. Compile finite, named actions on top of a base movement. Define which limbs may temporarily leave a vehicle contact. | Overlap on a joint is rejected. Independent gestures coexist. At the end of each action the base pose and grip return. Old tracks remain untouched. |
| P1A | Build stroke cycles, still-water poses, transitions, rescue and fatigue variations. Bind segment water level, depth, surface rings and bubbles. | Stroke seams, positive travel, waterline, submerged poses, emergence and deterministic seeking tested. |
| P1B | Author cabin and bike performances. Reuse seat attachment, wheel anchors and acceleration sway. Map driving cues from scripts. | Seat stays attached, idle hand stays on its anchor, driver returns to the wheel. |
| P2A | Build a time-sampled descent, worn pack, harness, suspension lines and two fabric silhouettes. Connect exit, opening, glide, landing, collapse and release. | No frame history, geometry attached to moving shoulders, continuous altitude through opening, ground contact and end state checked. |
| P2B | Author context gestures, pair and environment contacts. Bind the S3 vocabulary to supported actions. Reject incomplete placements instead of inventing heights. | Author can combine independent head and arm actions without replacing legs or changing older scenes. |
| P3 | Generate 11 isolated 16:9 stages. Render five short films and expose six interactive clip collections in Mo Animation. | Inspect representative frames. Run unit, scene, integration and existing movement tests. |

This is a motion-engine change. Equipment follows the animated skeleton in H3, outside the static City Kit catalog. No new dependencies or changes to old episode sources. All times are scene seconds, all world distances are metres. The descent is an artistic animation curve for film blocking. It is not a physical simulator.

## Delivered

The [movement catalog](../channel/h3/moves-roadmap.md#wave-8--bơi-lái-xe-và-nhảy-dù) lists 77 clips in rows 59–64. There are 21 swimming clips, 26 driver, passenger and motorbike performances, 15 airborne clips and 15 context gestures. Existing `swim` and `catch_breath` remain available.

Open [Mo Animation](http://localhost:4330/#_h3_wave8_air) and select **Danh sách chuyển động**. Search for **Wave 8**, choose a clip, then choose a scene to play from its marker. The five films are `air`, `water`, `road`, `context` and `rescue`. The six live collections are `strokes`, `driver`, `passenger`, `bike`, `poses` and `gestures`. The poses collection isolates body movement. Use the air film to review the equipment.

## Authoring

Use the following object as an actor's `motion` in a scene with a water surface at Y = 0. The character swims to the target, treads water, looks around and signals. The two gestures affect different joints.

```json
{
  "start": { "pos": [0, 0], "yaw": 0 },
  "segs": [
    { "t0": 0, "clip": "swim_crawl", "water": 0, "to": [0, 3], "arrive": 3 },
    { "t0": 3, "clip": "swim_tread", "water": 0, "fade": 0.92 }
  ],
  "actions": [
    { "clip": "scan_horizon", "t0": 4, "t1": 6.6 },
    { "clip": "signal_help", "t0": 4.3, "t1": 6.5 }
  ]
}
```

- Set `water` to the world surface height. Optional `depth` adds submersion to one segment. Ripples, splashes, bubbles and wet fabric follow the sampled timeline. S3 checks that a water prefab spans both endpoints and requires at least 1.65 m of depth for `swim_deep`.
- Use `motion.actions` for the cabin and context performances. Omitting `t1` uses the clip duration. The default blend is 0.18 s. The compiler rejects two overlapping actions that key the same joint. Explicit pair and world contacts retain priority.
- Keep the driver's `sit_drive`, seat attachment and wheel reaches. Add `{ "clip": "drive_shift", "t0": 1, "t1": 2.5 }` to `actions`. Only the moving hand leaves the wheel. See `road()` in [motion-wave8.mjs](../pipeline/h3/motion-wave8.mjs) for a complete moving vehicle and `rescue()` for the shoulder and dock targets.

For a compact descent use this actor motion in a scene lasting at least 9 seconds.

```json
{
  "start": { "pos": [0, 0], "yaw": 0 },
  "parachute": {
    "shape": "wing", "height": 17.2, "ground": 0,
    "open": 1.86, "land": 6.45, "drift": [1, 3], "wind": [0.24, 0.08]
  }
}
```

`compileSceneTracks` generates segments when `segs` is absent or empty. Choose `wing` or `round` and `land`, `hard_land` or `water_land` for `landing`. Match `ground` to the surface height on water. Optional `exit` and `release` set the start and detachment times. For custom staging, call [descentMotion](../channel/h3/engine/motion-descent.js) and edit the returned segments. The pack and fabric stay at touchdown after release.

## Rebuild and verify

Run from the repository root. The generator rewrites the generated scene, world and cast JSON under `episodes/_h3_wave8_*`. Make persistent changes in the generator or [review stages](../pipeline/h3/wave8-review.mjs).

```powershell
node pipeline/h3/motion-wave8.mjs
foreach ($stage in Get-ChildItem -Directory episodes/_h3_wave8_*) {
  node pipeline/h3/validate.mjs $stage.FullName
  node pipeline/h3/build.mjs $stage.FullName --skip-check
  node pipeline/h3/motion-check.mjs $stage.FullName
}
foreach ($id in 'air','water','road','context','rescue') {
  node pipeline/h3/render.mjs "episodes/_h3_wave8_$id" --out "wave8-$id.mp4"
}
node --test pipeline/h3/wave8.test.mjs pipeline/h3/arm-joints.test.mjs pipeline/h3/spine-joints.test.mjs pipeline/h3/foot-contact.test.mjs
node pipeline/h3/test-s3-vehicles-crowds.mjs
node pipeline/h3/anim-dashboard.mjs --port 4330
```

The five local films are silent H.264 at 1920 × 1080 and 30 fps. The player uses an optional `snapshots/<video-base>.poster.jpg` while paused before first play. Recreate posters and contact sheets from the final videos after editing shots.

## Verification and limits

- All 11 scenes passed validation, build and motion checks. Motion sampling at 30 fps found no joint pops, bone drift or hand penetration into the body. The largest measured rescue contact gap was 5.24 mm. Moving feet near the waterline can register as ground slide with no planted frames. Camera checks flag some close framing and a rescue cut for editorial review.
- All 34 automated movement tests and four S3 integration scenes passed. Each film composition passed the HyperFrames check. Browser checks covered both viewport sizes (1440 × 930 and 390 × 844), all 77 catalog entries, playback of five videos, seeking in six live scenes, and recovery from failed requests using simulated responses.
- S3 recognizes selected English swim and driving cues. A jump still needs authored placement and timing. Snagging is a pose. Vehicle switches, seat belts and gear selection use hand paths without mechanical actuation. The rescue ends at the dock edge. Contextual firearm animations are outside this release.
