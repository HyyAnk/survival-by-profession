# H3 Wave 7 — survival life kit (plan for Antigravity, 2026-12-11)

Owner decision 2026-12-11: after the fight core, the next H3 engine item is the everyday survival acting that fills most of a
20–28 min, 60-day story — searching for supplies, fortifying, camp life, desk / radio work, restraints. This file is the
whole brief: the lead agent and every subagent read it first. Report to the owner in **Vietnamese**; code, docs and on-screen
text stay English.

## 0. Where things stand (read, do not rebuild)

| Have (do not redo) | Where |
|---|---|
| Moves list waves 1–6 (rows 1–49) | `channel/h3/moves-roadmap.md` — Wave 7 = new rows **50–58** below |
| Everyday acting 1: stand variants, crouch / kneel / `kneel_tend`, `pick_floor`, `reach_forward` / `reach_up`, sit / lie + transitions, gestures, `hold_phone`, `phone_to_ear` | `channel/h3/engine/clips/acting.js`, docs/h3-architecture.md "Everyday acting" |
| Everyday acting 2: fear, tired / hurt, `door_push` / `door_pull` / `door_shut` / `door_hold`, `push_heavy` / `pull_heavy`, `pick_box` / `carry_box` / `put_box`, `hand_over` / `take_from` | `clips/acting2.js` (authoring helpers `armTo`, `armAt`, `legsTo` — reuse them), docs/h3-architecture.md "Wave 3" |
| Two bodies: carries, drags, `help_up`, `embrace`, `tend`, stretcher | `clips/twobody.js`, `engine/motion-carry.js` |
| Kit items held in a hand for the whole stage (`cast.items`, `holdItem`, `grip_*` anchors) | `docs/world-loader.md` §items, `engine/items.js` |
| Kit models with joints: `furniture` (table, desk, chair, bookcase, `filing_cabinet` drawer_1, wardrobe door_l/r, `shop_shelf`, bed), `appliances` (fridge / stove door), `workstation` (`desktop_pc`, `radio_desk`), `locker_safe`, `door`, `bottle` (cap), `food_can`, `bag`, `blanket` (incl. `sleeping_bag`), `camp_cook` (stove, lantern, candle, kettle), `paperwork` (notebook / map: live `page`), `phone`, `radio`, `first_aid` (bandage), `cutters_lock` (chain, padlock), `hammer`, `rope`, `pry_bar` | `channel/atlas/kit/items.json` + `channel/atlas/kit/models/*.mjs` |
| Canon set dressing per place (furniture already stands where scenes film) | `docs/h3-hero-sets.md`, `pipeline/h3/compile/dressing.mjs` |
| Breaking boards / doors (the reverse of boarding up) | `docs/h3-fx-roadmap.md` F5, `engine/fx-break.js` |
| Compiler verb table (words → clips, unknown → `gaps.json`) | `pipeline/h3/compile/lexicon.mjs` `VERBS` |

**Missing (= this wave):**
1. Items that change hands **mid-scene**: take from a shelf / drawer / the floor / a body, put down, put into a bag, hand to
   someone, two-hand grips (`docs/world-loader.md` lists this as open). Today only `pick_floor` + prefab `can` fakes it.
2. **Joints of placed kit items on the timeline**: a drawer slides out when the hand pulls, a fridge door opens, a laptop lid,
   a bottle cap (only vehicle doors are keyed today).
3. The moves themselves (rows 50–58).
4. Kit items: boards + nails, cutlery, matches / lighter, zip ties, duct tape.
5. Compiler words for all of it. Today these lines become gaps: "scroll / type at a desk screen", "load a magazine by hand",
   "hand tremble", "wrap a chain through door handles" (see `lexicon.mjs` `needs`).

## 1. Rules every agent follows

- **Work on a branch / worktree** `h3-wave7-survival` cut from `main`. The checkout is shared with other sessions; never commit
  on `main`, never merge into `main` without the owner's word. Another session (`h3-dead-pressure`) is editing
  `pipeline/h3/compile-scene.mjs`, `pipeline/h3/compile/fight.mjs` and docs/h3-architecture.md "Scene compiler" right now:
  **do not touch `compile/fight.mjs`**; `compile-scene.mjs` gets at most ONE added call line (SA7), merged last.
- **New files, not edits**: each subagent owns its own new files (table §3). Shared registries (`clips/index.js`,
  `prefabs.js` `Object.assign` line, `director.js` hook) are edited **only by the lead**, one line each, at merge time.
- **Opt-in, identical output**: a stage without the new fields renders exactly as before. After the merge every older H3
  motion stage must measure identical (`node pipeline/h3/motion-check.mjs <stage>`: pops, drift, lowest point unchanged).
- **Seek-safe and deterministic**: everything is a pure function of time t (no state carried frame to frame, no Math.random —
  seeded hash only). `node pipeline/h3/fx-seek-check.mjs` style check on the test stage.
- **Rig D facts**: the head is 45 cm across on a short body. Hands that go to the face (eat, drink, radio, cough) reach the
  FRONT of the head at the mouth (use the mouth point of `engine/speech.js` / rig3 face), never into the head sphere. Tool
  swings (hammer, sharpening, pry) are **hand-keyed**, never motion capture (moves-roadmap rule "the bat scene"). Author with
  `armTo` / `armAt` / `legsTo` from `clips/acting2.js`; feet that must not move stay planted (drift 0).
- **Owner rules that apply here**: no text, logos, numbers or patterns on items or clothing (story text only on a live `page`
  / screen, always legible); never Z-fighting (≥ 10–25 mm between layered faces, `COPLANAR_ZFIGHT` gate); no round belly, no
  beard on the protagonist; act WHILE the narration speaks (motion from t ≤ 0.25 s, no frozen waits); one place = one take;
  calm camera. The dead never rot.
- **Gate lean**: only picture breakage blocks (pops, hand off its grip, prop popping, limb through furniture / head, NaN,
  seek mismatch); taste is advice. After the first check **at most two fix rounds**, then stop and list weak spots with
  stage + time (mm:ss) + cause + suggested fix.
- **Token habits**: never read a whole big engine file (`director.js`, `prefabs.js`, `rig3.js`, `motion-track.js`); grep for the
  function you need. Long command output through `| tail -n 40`. Images: look at contact sheets, single frames only for a doubt.
- Never edit `.agents/rules/` or `.agents/skills/` by hand; finish with `node pipeline/sync-agent-rules.mjs --check` green.

## 2. Frozen names (so subagents can work in parallel)

Clip names, tags and the data API below are fixed now; change one only through the lead.

### 2a. Item hand-off API (SA1 builds it, everyone else writes against it)

Actor field `motion.items` (array, opt-in):
```jsonc
{ "t": 3.20, "act": "take",  "item": "can1",  "hand": "R", "from": { "place": "shelf1", "slot": 2 } }
{ "t": 5.10, "act": "stow",  "item": "can1",  "hand": "R", "to":   { "item": "bag1" } }            // into a bag / backpack
{ "t": 7.00, "act": "put",   "item": "bottle1","hand": "L", "to":  { "world": [x, y, z, yaw] } }
{ "t": 8.40, "act": "give",  "item": "bottle1","hand": "R", "to":  { "actor": "rhona", "hand": "R" } }
{ "t": 9.00, "act": "draw",  "item": "hammer1","hand": "R", "from": { "mount": "belt" } }          // stance-carry mounts
{ "t": 9.00, "act": "grip2", "item": "plank1", "hand": "L", "anchor": "grip_l" }                   // second hand on
```
- Scene field `scene.items: [{ id, kit: { id, variant, params }, at: { world | place+slot | actor+hand | mount } }]` = every
  movable item and where it starts. `place` = a placed kit item / dressing piece (shelf, drawer, table top) with named slots.
- Clips time the hand-off with tags: `grab: { u, hand }` and `release: { u, hand }` (u = 0..1 of the clip). When an actor's
  segment carries a clip with a `grab` tag, `motion.items[].t` may be omitted (`"t": "clip"`).
- Joint keys on placed kit items: `scene.itemKeys: [{ target: "cab1", joint: "drawer_1", keys: [[t, v], …], ease }]`, or
  `"by": { "actor": "you", "clip": "open_drawer" }` = the engine derives the keys from the hand path of that clip
  (the drawer follows the hand between `grab` and `release`).

### 2b. Clips (rows 50–58)

| Row | Group | Clips (exact names) | Owner |
|---|---|---|---|
| 50 | search furniture | `open_drawer_low` / `_mid` / `_high`, `shut_drawer` (hip bump variant `shut_drawer_hip`), `rummage_drawer` (loop), `open_cabinet` (two doors), `open_fridge`, `open_locker`, `search_shelf` (scan + reach + take, layer over a slow walk), `check_under` (kneel, look under a bed / desk) | SA3 |
| 51 | search things | `rummage_bag` (crouched over a bag on the floor), `stuff_bag` (item into a bag held open), `bag_on` / `bag_off` (backpack on / off the shoulders — ties into `docs/h3-stance-carry.md` mounts), `read_label` (turn a can in the hand), `search_body` (kneel by a corpse, pat down, roll it slightly — the dead stay still), `count_supplies` (items in a row on a table, hand taps each) | SA3 |
| 52 | fortify | `hold_board` (two hands press a board over an opening), `hammer_nail` (board pinned by the left hand, 3–4 blows; `release` after the last), `hammer_nail_high` (over the head height, on a chair or tiptoe), `wedge_chair` (chair under a door handle), `tip_furniture` (shove a cabinet over onto its side), `stack_lift` (lift a chair / box onto a pile), `test_barricade` (two shoves), `peek_gap` (eye to a gap between boards) | SA4 |
| 53 | chains & ties | `chain_handles` (wrap a chain round two door handles, 2 turns, padlock click), `tie_rope` (knot at waist height), `tape_wrap` (duct tape round a handle / a wrist) | SA4 |
| 54 | food & fire | `eat_can` (sit or stand: spoon from can to mouth, loop), `eat_hands` (bread / bar), `drink_bottle` (cap off, drink, cap on), `drink_share` (pass after drinking — uses `give`), `cook_stir` (crouch at a camp stove), `light_match` / `light_lighter` (flame event at the `flame` point → `fx` small fire / glow), `light_lantern` | SA5 |
| 55 | rest & watch | `bedroll_lay` (spread a sleeping bag), `sleep_side` / `sleep_back` (breath additive, small shifts), `wake_start` (sits up fast), `wake_slow`, `keep_watch_sit` (weapon across the lap, head scans), `look_out_window` (body beside the frame, half the face past the edge), `rest_head_hands` (despair), `tally_wall` (chalk mark on a wall: one stroke — the day count) | SA5 |
| 56 | care & tools | `bandage_self` (unwind round the forearm), `bandage_other` (standing or kneeling, the other holds out an arm — pair), `wash_face` (water from a bottle into cupped hands), `sharpen_blade`, `clean_gun` (pistol / long gun on the lap), `write_notebook` (live `page`), `read_map_table` (both palms on a map, a finger traces) | SA5 |
| 57 | fine hands | `type_keyboard` (both hands on a keyboard, loop), `mouse_click`, `scroll_phone` (thumb scroll over `hold_phone`), `radio_talk` (walkie to the mouth, thumb on the push-to-talk), `load_magazine` (thumb rounds into a magazine), `hand_tremble` (additive fine shake, both hands, kind "additive"), `count_rounds` | SA6 |
| 58 | restraint + get-ups | pair `zip_tie_wrists` (tier) + `zip_tied` (tied one, wrists together in front / behind), `bound_stand`, `bound_sit`, `bound_walk` (gait with wrists bound), `cuff_to_rail`, `untie`; get-ups that were missing: `hug_knees_up`, `sit_wall_up` | SA6 |

Every clip: `stand: true` when it stands; `prop` / `grab` / `release` tags where it holds something; mirror `_l` only where
the story needs the other side (doors, windows); loops seamless; a one-shot ends in a pose another clip can take over.

## 3. Subagents

Phase A and Phase B start **together** (the names above are frozen). Phase C starts when A1 is merged into the wave branch.

| Agent | Phase | Owns (new files) | Done when |
|---|---|---|---|
| **SA1 Hand-off core** | A | `channel/h3/engine/motion-handoff.js` (+ `engine/item-keys.js` for joint keys); the director hook is a one-line proposal to the lead | §2a works: take / put / stow / give / draw / grip2 + `scene.itemKeys` incl. `by: { actor, clip }`; the item sits on its grip every frame it is held (≤ 2 cm), never jumps when not held, rests on its surface when put (no floating, no sinking > 5 mm); two-hand grip by IK onto `grip_l`; items inside a bag hidden, bag `fill` param rises; seek-safe. Mini stage `episodes/_h3_wave7_core/` (`pipeline/h3/motion-wave7-core.mjs --probe`): can shelf → hand → bag; drawer follows the hand; bottle handed over; plank with two hands |
| **SA2 Kit items** | A | new models in `channel/atlas/kit/models/`: `plank.mjs` (variants plank, pallet_board, plywood; anchors `grip_l` / `grip_r`, points `nail_1..4`), `fixings.mjs` (nail, nail_box, screw), `cutlery.mjs` (spoon, fork, can_opener), `fire_starter.mjs` (matchbox + match with `flame`, lighter with lid joint + `flame`), `zip_tie.mjs` (states open / closed loop), `duct_tape.mjs` (roll, strip) | Catalog entries appended to `items.json` (append only — **the owner authorizes this wave to append these six entries; no edit to other entries**); each model by `pipeline/atlas/ITEM_BRIEF.md`: `model-check.mjs` green, sheet looked at, `status: 'review'` (owner approves in Kho 3D). Until approved, SA3–SA6 may use them in test stages |
| **SA3 Search clips** | B | `channel/h3/engine/clips/survival-search.js` (rows 50–51) | all clips in §2b rows 50–51, against the `furniture` / `appliances` / `locker_safe` / `bag` / `food_can` models' real anchor heights (drawer handle heights from the model files) |
| **SA4 Fortify clips + board-up** | B | `clips/survival-fortify.js` (rows 52–53) + `channel/h3/engine/board-up.js` (prefab `board_up`: boards appear on an opening at their nail times, nails show, the boards stay in later stages of that place through the hero-set state file; reuse the board geometry of `fx-break.js` if exported, so `fx-break` can later tear the same boards down) + moving colliders for a pushed / tipped piece of furniture | rows 52–53; a window boarded with 3 boards by `hold_board` → `hammer_nail` ×3 reads; hammer blows land on the nail point (≤ 2 cm), foley events `hammer_nail` emitted for `fx-foley.mjs`; a tipped cabinet blocks a door (collider) |
| **SA5 Camp-life clips** | B | `clips/survival-camp.js` (rows 54–56) | rows 54–56; spoon / bottle reach the mouth point of rig D, never inside the head; flame events drive a small `fx` glow (+ light) at `flame`; `tally_wall` leaves a decal stroke (day count readable, no text) |
| **SA6 Fine hands + restraint** | B | `clips/survival-hands.js` (row 57), `clips/survival-pair.js` (row 58) | rows 57–58; `type_keyboard` hands on the `desktop_pc` keyboard plane (live screen keeps reading); `radio_talk` uses `radio` walkie anchors; pair clips placed like `hand_over` / `take_from` (same t0, fixed spacing) |
| **SA7 Compiler** | C | `pipeline/h3/compile/survival.mjs` + new `VERBS` rows in `pipeline/h3/compile/lexicon.mjs` (append only) + ONE call line in `compile-scene.mjs` (proposed to the lead, merged after `h3-dead-pressure`) | Words → clips for every row 50–58 (and the four current `needs` gaps become real moves); the compiler picks the furniture / item from the place's dressing pool or layout marks (`docs/h3-hero-sets.md`), stands the actor at its working spot (drawer front ≈ 0.45 m, window side), writes `scene.items`, `motion.items`, `scene.itemKeys`, loops the clip to the clause length; the hands of the day (`compile/props.mjs`) decide which hand holds what; anything it cannot place → `gaps.json` (never guessed silently) |
| **SA8 Test stage + fixture + gates** | C | `pipeline/h3/motion-wave7-survival.mjs [--probe]` → `episodes/_h3_wave7_survival/` (one row per group 50–58), `pipeline/fixtures/H3-E904_script_final.md` (short H3 fixture: Day 3 in a flat — search the kitchen, board the window, eat by lantern, chain the door, radio call, type at a PC, keep watch, tie a bitten stranger), `pipeline/h3/test-s3-survival.mjs` | Probe gates (block): `HAND_OFF_PROP` (held item > 2 cm off its grip), `PROP_POP` (item moves while not held), `THROUGH_FURNITURE` (hand / forearm inside a furniture box), `HAND_IN_HEAD` (hand inside the head sphere), `HAMMER_MISS` (blow > 2 cm from the nail point). `motion-check` 0 pops; `validate.mjs` + `fx-seek-check.mjs` green; the fixture compiles with **0 gaps** on these verbs |
| **Lead (Antigravity main)** | all | registries (`clips/index.js`, `prefabs.js`, director hook), merges, docs | see §4 |

Fixture script: follow the H3 script format of the existing fixtures (`pipeline/fixtures/H3-E903_script_final.md`) and
`docs/script-h3-bridge.md` (dialogue lines, `% CAST`, `% STAGE`, `building_map`, `props[].item`, `loadout`).

## 4. Lead checklist

1. Branch / worktree `h3-wave7-survival` from `main`; copy this file in; spawn SA1, SA2, SA3, SA4, SA5, SA6 at once (each gets
   this file + its row of §3). Answer their questions; a frozen name changes only through you.
2. Merge SA1 first; add the one-line hooks (director, `clips/index.js`, `prefabs.js`); run `_h3_wave7_core --probe`. Then spawn
   SA7 + SA8.
3. Merge SA3–SA6 as they finish; each must pass its rows on SA8's stage. Then SA7 (its `compile-scene.mjs` line after
   `h3-dead-pressure` has landed on `main` — rebase on `main` first).
4. Full check: every older H3 motion stage measures identical (list them with `ls pipeline/h3/motion-*.mjs`; run their
   `--probe` / `motion-check`), `test-s3-vehicles-crowds.mjs` still green, `test-s3-survival.mjs` green,
   `node pipeline/sync-agent-rules.mjs --check` green.
5. Docs: a new section "Wave 7 — survival life" in `docs/h3-architecture.md` (API §2a, clips, gates, stages); Wave 7 table rows
   50–58 in `channel/h3/moves-roadmap.md` with status; `docs/world-loader.md` open item "items picked up / put down / handed over
   mid-scene" marked done; ONE line in `CLAUDE.md` (H3 list) — no long text there.
6. Render the test stage for the owner (16:9) and report in Vietnamese: the mp4 full path, what each row shows with mm:ss,
   weak spots (stage + mm:ss + cause + fix), what is waiting for the owner (Kho 3D approval of the SA2 models). Do not merge into
   `main` until the owner says so.
