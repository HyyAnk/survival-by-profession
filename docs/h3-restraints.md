# H3 restraint animation and attachments

A Wave 7 item has one owner at a time. The carried City Kit model and its fitted display share a timeline. Two rings follow the final hand and elbow transforms, including actor scale and sleeve thickness. Each frame is evaluated at scene time, so a reverse seek restores the original pose and item visibility.

## Scene contract

Use `zip_tie.standard`, `zip_tie.heavy`, `cutters_lock.cuffs` or `rope.coil` / `rope.hank`. A carried item becomes worn at `zip_cinch` on the existing paired clip. The `untie_snap` event hides the worn item. A subsequent explicit take or draw restores the carried display.

```json
{
  "items": [
    { "id": "tie1", "kit": { "id": "zip_tie", "variant": "standard" }, "at": { "actor": "you", "hand": "R" } }
  ],
  "actors": {
    "you": { "motion": {
      "segs": [{ "t0": 0, "clip": "zip_tie_wrists" }, { "t0": 3, "clip": "idle_alert" }, { "t0": 8, "clip": "untie" }],
      "items": [
        { "t": "clip", "act": "bind", "item": "tie1", "to": { "actor": "alex" } },
        { "t": "clip", "act": "unbind", "item": "tie1", "to": { "actor": "alex" } }
      ]
    } },
    "alex": { "motion": {
      "segs": [{ "t0": 0, "clip": "zip_tied" }, { "t0": 2.6, "clip": "bound_stand" }, { "t0": 8, "clip": "released" }, { "t0": 10.2, "clip": "idle_alert" }]
    } }
  }
}
```

- Use numeric `t` in seconds for an explicit change. For `t: "clip"`, `after` selects the earliest eligible marker and `clip` can narrow the match. A missing marker raises a scene error.
- Start already wearing an item with `at: { "actor": "alex", "wrists": true }`. For a fixed vertical post, add `"rail": [x, y, z]` in world metres to that object or to `bind.to`. Only the right wrist is occupied in that case. Moving fixtures need their own tracked anchor.
- Use the matching `bound_stand`, `bound_walk`, `bound_sit` or `cuff_to_rail` clip. The fit follows actor motion. It does not simulate forces or constrain arbitrary animation. S3 selects `cuff_wrists` and `cuffed` for metal cuffs, then `uncuff` and `released`. Rope and zip ties use the original tying gesture and `untie` with `released`. A passive description supplies the worn item, defaulting to a standard tie if the material is unspecified. S3 estimates the post position from the door or cell opening for the rail pose.
- Old Wave 7 paired `give` events continue to work when the two matching clips start together. Ordinary gifts retain their hand destination. Recompile to get the updated spacing and full paired duration.

## P1 performances

| Staging | Clips | Item timing |
| --- | --- | --- |
| Metal cuffs, front | `cuff_wrists` with `cuffed` | `bind` at `cuff_close`, 65% of 2.6 s |
| Metal cuffs, behind | `cuff_wrists` with `cuffed_back` | Same marker, actors facing the same direction |
| Paired release | `uncuff` or `untie` with `released` or `released_back` | One `unbind` on the helper at `cuff_open` or `untie_snap`, 70% of 2.2 s |
| Hands behind | `bound_back_stand`, `bound_back_walk`, `bound_back_sit` | Keep the wrist item active |
| Kneeling | `bound_kneel`, `bound_back_kneel` | Knees carry the weight |
| Lying on the floor | `ankles_bound_lie`, `bound_lie` | Ankles only or separate ankle and wrist items |
| Seated or upright | `bound_chair`, `bound_post` | Add the fixture and a torso rope |
| Struggle | `bound_struggle`, `bound_back_struggle` | Two `restraint_tug` markers per cycle, no ownership change |
| Escape | `bound_break_free` | `unbind` on the wearer at `wrists_free`, 56% of 2 s |
| Escort | `escort_walk` with `bound_back_walk` or `bound_walk` | Parallel paths, same timing and a hand reach on the escort |

Use one item id per active site. The `restraint` field works in `at` and in `bind.to`. The wrist site also accepts the original `at.wrists` flag. Only wrist items reserve hands. Release one item by id, even if multiple items share an actor. Use explicit seconds to change several items on the same frame.

```json
[
  { "id": "tie1", "kit": { "id": "zip_tie", "variant": "heavy" }, "at": { "actor": "alex", "restraint": "wrists" } },
  { "id": "ankles1", "kit": { "id": "rope", "variant": "coil" }, "at": { "actor": "alex", "restraint": "ankles" } },
  { "id": "seat1", "kit": { "id": "rope", "variant": "hank" }, "at": { "actor": "alex", "restraint": "chair" } },
  { "id": "strip1", "kit": { "id": "duct_tape", "variant": "strip" }, "at": { "actor": "alex", "restraint": "mouth" } }
]
```

Wrists and ankles accept cuffs, zip ties or rope. The `chair` and `post` sites use rope. The mouth strip tracks the Rig D face patch. Torso loops follow the chest and assume a stationary fixture. For a unit-height actor facing +Z, the demo places the City Kit chair at Z −0.38 m and the post at Z −0.21 m relative to the root. Rotate the offsets with the actor. Moving furniture and physical rope tension are outside this contract.

Use explicit motion segments for the additional poses and escort. The [demo](../pipeline/h3/restraint-demo.mjs) includes a moving `handR` reach to the other actor's `elbowL`, matching footfalls, paired markers, and eleven camera shots. Existing script cues select the front-facing pair automatically.

## P1.5 zombie reactions

The motion viewer filters clips by the selected outfit. `clipCatalog()` keeps the original `zombie` flag and exposes `shared` for 21 recipient poses and actions. The viewer preserves a valid shared selection when changing actor type. The helper gestures remain human-only. When shared poses play on a zombie, the default hand and face are `claw` and `dead_snarl`. Explicit segment overrides still win.

| Wrist state | Stand and walk | Reactions |
| --- | --- | --- |
| Front | `z_bound_stand`, `z_bound_walk` | `z_bound_struggle`, `z_bound_bite`, `z_bound_claw` |
| Behind | `z_bound_back_stand`, `z_bound_back_walk` | `z_bound_back_struggle`, `z_bound_back_bite` |
| Right wrist on a rail | `cuff_to_rail` with a fixed world anchor | `z_rail_claw`, `z_rail_bite` |

The front claw clip moves both hands together. A claw attempt with both hands behind the back becomes a struggle. The rail version moves the free left arm. Bite and swipe cues signal an attempt through `bound_snap` and `bound_swipe`. They add no hit, damage or release event.

S3 reads English action lines outside designated fight and vehicle scenes. An existing wrist item or a wrist restraint in the zombie's cast state can establish the starting pose. For example, “Alex is tied with rope behind his back.” followed by “Alex struggles.” and “Alex shambles forward.” keeps the same item and rear hold. A human helper can also handcuff or release a named zombie. Use a name or actor ID when several zombies are present. Ambiguous restraint requests generate a staging gap. Specify ankle, chair and post items explicitly in the scene. A rail can be authored as a world point or staged near a door or cell opening.

The [18-second zombie fixture](../pipeline/h3/zombie-restraint-demo.mjs) compiles all eleven new clips from action lines. The ordinary viewer previews skeleton motion. The built fixture also renders the fitted items.

## Verification

Run these commands from the project root to regenerate the 28-second fixture and inspect the built scene. For the zombie version use `zombie-restraint-demo.mjs`, replace `_h3_restraints` with `_h3_zbound` and use `--at 15.25 --others "1.3,5.31,10.99,16.96"` for the seek check.

```powershell
node --input-type=module -e "import * as d from './pipeline/h3/restraint-demo.mjs'; import fs from 'node:fs'; const p='episodes/_h3_restraints/'; fs.mkdirSync(p,{recursive:true}); for(const [k,v] of Object.entries(d)) fs.writeFileSync(p+k+'.json',JSON.stringify(v,null,2))"
node pipeline/h3/validate.mjs episodes/_h3_restraints
node pipeline/h3/motion-check.mjs episodes/_h3_restraints
node pipeline/h3/build.mjs episodes/_h3_restraints
node pipeline/h3/fx-seek-check.mjs episodes/_h3_restraints --at 23.25 --others "1.8,10.3,15.5,26.9"
```

Run `node --test pipeline/h3/restraints.test.mjs pipeline/h3/captive.test.mjs pipeline/h3/zombie-restraints.test.mjs`, `node pipeline/h3/motion-wave7-core.mjs --probe`, `node pipeline/h3/motion-wave7-survival.mjs --probe` and `node pipeline/h3/test-s3-survival.mjs`. The survival probe samples both wrist frames on Rig D through the last frame of the seated pose. The E904 fixture checks the item owner and verifies that sitting does not cut off the paired motion.
