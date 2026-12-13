# H3 looting and inventory

The [supply room](../pipeline/h3/loot-demo.mjs) is a 29-second, eight-shot Rig D review scene. Regenerate the scene from the project root with the commands below.

```powershell
node pipeline/h3/loot-demo.mjs
node pipeline/h3/validate.mjs episodes/_h3_loot
node pipeline/h3/motion-check.mjs episodes/_h3_loot --json episodes/_h3_loot/motion.json
node pipeline/h3/build.mjs episodes/_h3_loot
node pipeline/h3/render.mjs episodes/_h3_loot --workers 2 --out supply-run.mp4
node --test pipeline/h3/loot-*.test.mjs
```

## Authoring

For a direct stage, call `compileLoot(scene, plan)` from `pipeline/h3/compile/loot.mjs` before saving the scene. For S3, put the same plan under the matching building map entry's `loot[stage.id]`. Use the full stage directory name. The optional `lineIds` array excludes those narration lines from automatic survival scheduling. Reserve a clear time window for authored actions. Existing body segments in that window are replaced. The compiler rejects overlapping item cues or a sequence that runs beyond the scene.

```json
{
  "fixtures": [
    {"id":"cab","kit":{"id":"furniture","variant":"filing_cabinet"},"pos":[0,0,0]}
  ],
  "items": [
    {"id":"pack","kit":{"id":"bag"},"at":{"actor":"you","mount":"pack"}},
    {"id":"tin","kit":{"id":"food_can","variant":"can"},
     "at":{"place":"cab","slot":"drawer_1","offset":[0.065,0.17,0.097],"rot":[0,0,1.5708]}}
  ],
  "cues": [
    {"place":"cab","items":["tin"],"search":true,"mood":"listen","close":"fast"},
    {"op":"stow","item":"tin","pocket":"cargo"},
    {"op":"open","bag":"pack"},
    {"op":"draw","item":"tin","pocket":"cargo"},
    {"op":"stow","item":"tin","bag":"pack"},
    {"op":"close","bag":"pack"},
    {"op":"move","bag":"pack","position":"back"}
  ]
}
```

Cues default to actor `you` and start at the preceding cue's end unless `t` is supplied. Values use seconds, metres and radians. Each movable object has one instance ID. A new scene may opt into the previous inventory with `"continueFrom":"s01_third_floor_flat"` in its plan. The source stage must already exist in the same build. Only carried items, their contents and the last backpack state follow. A bag left on the floor stays in the old scene. Reuse the same character IDs.

| Group | Clips | Authoring controls |
| --- | ---: | --- |
| Furniture | 11 | `place` targets a fixture. Use `items:[]` for an empty search. `slot` constrains the source. `bag` packs each item in order. `open:true` assumes a fixture already posed open. Drawer and wardrobe support `close`. |
| Pack and pockets | 30 | Use `open`, `close`, `hold`, `sort`, `move`, `stow` and `draw`. Positions are `front`, `floor` and `back`. Specify the ground point with `world:[x,y,z]` when lowering. Pockets are `front`, `rear`, `cargo`, `jacket`, `chest` and `sling`. |
| Pickup | 10 | `op:"pickup"` uses an item at `world:[x,y,z,yaw]`. Height selects the reach. `posture`, `corner`, `moving` and `inspect` guide floor pickups. Explicit `style` accepts quick, squat, kneel, stride, pinch, long, heavy, repeat, corner or inspect. Use objects with two grip anchors for two-hand lifts. |
| Reactions | 8 | `op:"react"` with `mood` watch, listen, hurry, choose, examine, full, disappointed or fumble. A fumble requires a held item and a landing point in `world`. The other seven preserve ownership. |

## Staging collection

Show the object in the hand, let the hand reach the chosen pocket or bag, then hide the object at release. Keep its ID for later retrieval. Choose a visually plausible destination for the shot. Backpacks, handheld bags and all six pockets accept additional props even when they look full. Older `opening` values are ignored.

Leave weight and dimensions out of ordinary scenes. For an effortful lift, use `style:"heavy"` with both hands available. Older `massKg` and `size` estimates can suggest a two-hand pose when the supporting hand is free. They never consume carrying capacity.

For close-ups, optional `fillWeight` controls how much an item changes the bag silhouette. It defaults to 0.35, accepts zero for a prop that adds no visible bulk, and selects the larger pack gesture above 0.35. The rendered fullness stops at 1. The `full` reaction plays only when scripted.

## Boundaries and checks

- S3 recognizes common English phrases for drawers, cabinets, shelves and bags. Author complex combinations and exact item identities with cues. A clip selected in isolation demonstrates the pose. It needs a scene with fixtures and hand-offs to show the props.
- A held bag uses the left hand. A wearable pack uses the dedicated pack model and replaces the actor's decorative backpack in S3. Pocket attachments follow the garment bones on the right side. The overlay does not simulate fabric.
- Pick a clear standing spot within reach of the target. Staging assumes a clear approach and one serial interaction at a time. Check custom fixture slots and nonstandard character proportions in the intended shot.
- A `t:"clip"` item event with `clip` and `clipStart` belongs to that occurrence. A missing marker raises `ITEM_TIMING`. Legacy unbound scenes retain cursor-based timing.
- The tests sample all 59 clips for finite poses, measure hand contact on representative props, exercise rewind, invalid input and inventory continuity, and replay all frames of the review scene. The review movie covers a representative sequence. It does not visually certify every combination of clothing, item and camera.
