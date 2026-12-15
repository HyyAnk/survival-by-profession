# H3 Weapon & Item Stance, Mount & Carry System

See [prop performance and review](h3-prop-review.md) for clip masks, the handheld catalogue, acting, the review page and current verification. A riot shield has three poses. Both `ready` and `rest` keep the left fist on `grip_l` and the forearm against `arm_l`. In `ready` the panel covers the front. In `rest` the elbow drops beside the ribs and the upright panel turns edge-on to the listener. In `stowed` the shield hangs from `mount_back` and frees the arm. Patrol and old `carry` keys use the back. Right-hand shield assignments move to the left, with the paired item and its metadata moving to the right.

Ordinary dialogue uses the resolved speaker and addressee. A held panel turns to the side over 0.7 s before the first line and stays there through replies and cuts until another cue changes it. An explicit ready stance, a fight window or a shouted line suppresses the automatic turn. Speech alone never draws a stowed shield.

The compiler (`compile/shield.mjs`) combines explicit staging, same-day continuity, narrated changes and busy windows. The Viewer and Film use the same 1.15 s transition around the left shoulder. `prop-shield.js` fits the elbow and grip to the live skeleton, including seated poses. On foot, the raised shield follows the left shoulder and turns with the torso. The forearm stays horizontal just below shoulder height and the panel stays vertical through the forward lean of a run. `item-finishes.js` fits the cuff and back loops on the rendered instance. Recompile and repackage older takes to replace any baked arm tracks.

Technical reference for the H3 3-D stance, carry, body-mount, and draw/stow pipeline (implemented across `channel/atlas/kit/`, `channel/h3/engine/`, and `pipeline/h3/`).

---

## 1. Four Standard Stances (`stance`)

Every handheld item or weapon on an actor occupies one of four stances at any time `t`:

| Stance | Description | Hand & Mount Behavior | Typical Triggers |
|---|---|---|---|
| **`stowed`** | Sheathed, holstered, or slung on the body | Item attaches via `mode: "stow"` to one of 7 body mounts (`holster`, `belt_l`, `pelvis_back`, `back`, `chest`, `shoulder_r`, `head`). Hands stay free. | Casual dialogue, driving (`seat_driver`/`seat_rider`), climbing ladders/fences/ropes, two-handed crate carry (`carry_box`), pushing, or `% STAGE ... (stowed)`. |
| **`carry`** | Carried casually during movement or patrol | Held in hand (`grip_carry` if defined) in a relaxed, low-fatigue pose compatible with `walk` / `jog` / `stand_relaxed` (e.g., an item at the hip or carried at the side). `aim` and auto-two-hand IK are disabled. | Default stance for weapons held in `loadout` (`right`/`left`/`both`) outside combat, patrol scenes, or `% STAGE ... (carry)`. |
| **`ready`** | Raised defensive or alert guard stance | Uses primary combat grip (`grip_r`/`grip_l`), two-hand IK (`twoHand: true`) when appropriate, and alert guard clips (`shield_guard`, `pistol_low`, `longgun_ready`, `melee_ready`, `melee_ready_1h`, `blade_ready`, `knife_ready`). | Threatened patrol (`% STAGE ... (ready)`), approaching zombies, pre-fight alert lead-in (`f.t0 - 0.65 s`), or `"raises ... shield"` / `"draws"` narration. |
| **`engage`** | Active firing, striking, bracing, or device use | Active combat/aim/device clips (`pistol_aim`, `longgun_aim`, `shield_brace`, `shield_bash`, melee `attack`, `flashlight_aim`, `radio_talk`). | `[FIGHT]` blocks, gunfire, blows, shield bashes, active flashlight aiming. |

---

## 2. Body Mounts & Anchors

### 2.1. Body Mounts (`channel/h3/engine/items.js` & `rig3.js`)

| Mount ID | Parent Bone (`rig3`) | Primary Items | Auto-Adjustment Rules (`items.js`) |
|---|---|---|---|
| `holster` / `belt_r` | `pelvis` (`holsterAnchor`) | `pistol`, `flare_pistol`, `shotgun.sawn_off` | Outer right hip (`x = -0.165`), muzzle angled downward. |
| `belt_l` | `pelvis` | `knife`, `baton` (`police`/`riot`), `flashlight`, `radio.walkie`, `keys`, `throwable`, `wrench`, `ammo_kit` | Outer left hip (`x = +0.165`). |
| `pelvis_back` | `pelvis` | `axe.hatchet`, `axe.crash_axe`, `pry_bar.short_bar`, `rope.hank` | Horizontal across small of back (`z = -0.145`). |
| `back` | `upperChest` | Long guns (`carbine`, `shotgun`, `hunting_rifle`), `riot_shield`, `axe`, `pry_bar`, `bat`, `hammer`, `sword.katana`, `bow`, `pole_tool`, `blanket` | **Auto-reroute:** If `fig.mountMeta?.hasBackpack` is true and the item has `mount_chest`, `back` automatically reroutes to `chest`. Otherwise shifts backward (`-0.14 m`) with coat/jacket padding. |
| `chest` | `upperChest` | Two-point slung rifles/carbines, `binoculars`, `first_aid.stethoscope`, `radio.handset`, or backpack-rerouted long guns | Diagonal across upper chest (`z = +0.145`) with coat/jacket padding. |
| `shoulder_r` | `upperChest` | `bag.satchel`, `first_aid.doctor_bag` | Right shoulder strap drop to hip. |
| `head` | `head` | `flashlight.headlamp` | Brow ridge (`y = +0.08`, beam `+Z`). |

### 2.2. Model Anchors (`channel/atlas/kit/models/*.mjs`)

- **`grip_carry`** (`k.grip`): Alternate hand grip used when `attach.stance === "carry"` (e.g., balance point on `axe`/`pry_bar`/`pole_tool`/`carbine`/`shotgun`/`hunting_rifle`/`bat`/`hammer`/`knife`/`sword`/`baton`/`bow`).
- **`mount_back`**, **`mount_chest`**, **`mount_belt`** (`k.point` with `pos`, `dir`, `up`): Align item local axes cleanly onto body mounts via `basisQuatFromDirUp()` in `items.js`. Enforced by `pipeline/atlas/model-check.mjs` (`/^mount_/` requires `dir` & `up`) and visualized in `channel/atlas/kit/item-three.js`.

---

## 3. Clip Catalog (`channel/h3/engine/clips/carry.js`)

Registered in `channel/h3/engine/clips/index.js` (`CARRY_CLIPS`, 22 clips):

| Category | Clips | Layer Mask | Purpose |
|---|---|---|---|
| **Riot Shield** | `shield_carry_horiz`, `shield_guard`, `shield_rest`, `shield_carry_to_guard`, `shield_guard_to_carry` | `armL` | `shield_carry_horiz` is a legacy rest pose. New scenes release the left arm on the back mount and restore a two-point forearm contact on draw. |
| **Riot Shield Combat** | `shield_brace`, `shield_bash` | `upper` / `full` | Shoulder brace stance and forward shield bash (`oneshot` with `strike` hit & `push` knockback). |
| **Firearms** | `pistol_carry_low`, `pistol_holster`, `longgun_carry_onehand`, `longgun_sling_chest` | `armR` / `upper` | Low patrol carry for pistol/rifle, one-shot holster (`pistol_holster`), and chest sling stance. |
| **Melee & Tools** | `melee_carry_low`, `melee_carry_shoulder`, `knife_carry_low`, `pole_carry_horiz`, `melee_ready_1h` | `armR` / `upper` | Relaxed thigh carry, shoulder carry (`axe`/`bat`), blade rear-angle carry, two-hand horizontal pole carry, and one-hand melee guard (paired with shield/flashlight). |
| **Mount Transitions** | `back_draw`, `back_stow`, `belt_draw`, `belt_stow`, `belt_draw_l`, `belt_stow_l` | `armR` / `armL` | Over-shoulder reach & hip draw/stow oneshots synced with `scene.items[].attach` switch timestamps. |

---

## 4. Scene Compiler & Validation (`pipeline/h3/`)

1. **`pipeline/lib/layout.mjs` & `pipeline/h3/compile/layout.mjs`:**
   - `SLOTS` accepts `right`, `left`, `both`, `back`, `chest`, `belt`.
   - `defaultStowMount(itemId, variant, slot)` assigns `holster`, `belt_l`, `pelvis_back`, `chest`, or `back` consistently across `handsFor()` and `props.mjs`.
   - `% STAGE` clauses parse optional stance notes (`(carry)`, `(ready)`, `(stowed)`, `(engage)`) into `cl.hold.stance`.
2. **`pipeline/h3/compile/props.mjs` & `compile-scene.mjs`:**
   - `riot_shield` is compiled into `scene.items[]` (`createSceneItems()` hides `fig.shieldGroup`), eliminating the obsolete flat-fist shield `gap`.
   - `resolveActorStances()` coordinates `armL` / `armR` / `upper` layer tracks and `scene.items[].attach` timelines:
     - Starts other patrol items in `carry` (`stance: "carry"`, `grip: "grip_carry"`, `aim: false`) unless overridden.
     - Auto-stows weapons before driving (`seat_driver`/`seat_rider`), climbing (`ladder_*`/`climb_*`/`rope_*`), or heavy two-hand tasks (`carry_box`/`push_heavy`/`pick_floor`), then restores Afterward.
     - Transitions `carry` -> `ready` before `[FIGHT]` (`f.t0 - 0.65 s`), yields `armR` to `fight.mjs` blows/gunfire, and returns to `carry` after calm returns.
3. **`pipeline/h3/validate.mjs` Gate (`[STANCE_CONFLICT]`):**
   - Emits a `[STANCE_CONFLICT]` warning if any actor holds an active `ready` or `engage` weapon/clip while driving (`seat_driver`/`seat_rider`), climbing (`ladder_*`/`rope_*`/`climb_fence`), or carrying a crate (`carry_box`/`push_heavy`).
