# H2 Engine Architecture & Maintenance Guide

## 1. Modular Engine Source (`channel/h2/src/`)

`channel/h2/rig.js` and `channel/h2/stage.js` remain classic single-IIFE browser/Node-VM bundles so every consumer (`build.mjs`, `preview.mjs`, `reel.mjs`, `sheets.mjs`, `engine-node.mjs`, `regress.mjs`, HyperFrames) loads them with zero runtime overhead.

Their source-of-truth modules live under:
- `channel/h2/src/rig/` (10 domain modules + `_header.js` / `_footer.js` / `manifest.json`)
- `channel/h2/src/stage/` (16 domain modules + `_header.js` / `_footer.js` / `manifest.json`)

### Workflow
Edit the focused module inside `channel/h2/src/rig/` or `channel/h2/src/stage/`, then rebuild:

```bash
node pipeline/run.mjs h2-bundle          # rebuild rig.js & stage.js + node --check
node pipeline/run.mjs h2-bundle --check  # verify dist matches src byte-for-byte
node pipeline/run.mjs h2-bundle --stats  # print module line/size breakdown
```

### Key Stage Modules
- `00_core_timeline.js`: `HOOKS` registry, `M2..M30E` gates, `F13` fire, actor kinematics & `actorJoints` dispatcher
- `30_shot_runtime.js`: `mountShot`, `renderShot`, LRU lazy mount/unmount `segment` (`MAX_INACTIVE = 1`, look-ahead: the next shot mounts 1 s before its cut so its `<image>`s are loaded at its first frame), minimal DOM z-order reconciliation
- `75_recap_slowmo_plx28.js`: `H2R` time warp, `SLOWMO28`, `PLX28` WebGL plate parallax (camera-unchanged frame skip, resolution cap, `dispose`; `fire` / unfollowed `glow` shift by the depth map at their point — `mapK` / `setAt`)
- `94_motion_28_30_e016.js`: Motion 28 feelings, Motion 29 figure rim lights / motes / suspense / two-people, Motion 30 crowd drag
- `99_motion_32_extinguisher.js` (+ rig `95_motion_32_extinguisher.js`): Motion 32 fire extinguisher kit — `EXT32S.norm` (called in `mountShot`), the nozzle `ext_blast`, `m32_sprayMove` joints hook; rig: `grip: "auto"` prop, ext poses, matrix family `ext`, CQB field `nz`
- `99b_motion_33_accuracy.js`: Motion 33 fight accuracy — `M33S.place` (called in `mountShot` right after `resolveAutoBlows`: named weapon blows get `_sp` + `_place33` and the auto step-in in `addStrikes`), `M33S.variant` (ungated, called by `poseOf`: `<blow>~d8 / ~u6 / ~s2` names)
- `99c_motion_34_gunmen.js`: Motion 34 living gunmen — `GUN34.pre` as the mount pre hook `m34_gunmen` (gunfire `miss` → aimed points + `bullet_hit` impacts, `wound` / `disarm` → clutch + `drop` steps, before the motion-21 pass expands them)
- `99d_motion_35_hand.js`: Motion 35 hand to hand — `HAND35.pre` as the mount pre hook `m35_hand` (defend → block / miss + defender poses, `ko`, `slam` → grip + absolute `go`s + kill hit with `rest.against`, `exchange35` places living-vs-living empty-hand blows in time order)
- `99e_motion_36_dead.js`: Motion 36 — `DEAD36.pre` (mountShot, before resolveAutoBlows): a body killed and struck again lies where it fell (`_d36` read by poseBefore / spotBefore / posBefore); the motion-36 extinguisher fixes live in `99_motion_32_extinguisher.js` (`norm(st, m36)`: hand-0 swap, `comp36` kneeling composites; ext_blast body-in-the-jet; sprayMove starting pose)
- `99f_car_cabin.js`: in-car scenes (2026-11-23, no motion gate) — OBJ `car_cabin` (side / front / rear set-ups, seats via `OBJ.car_cabin.seat` + `seatCur`, the one hook in `30_shot_runtime.js`'s object-seat branch keeps a posed rider seated), OBJ `plate_scroll`, `H2Stage.CAB37`; the vehicle key `cruise` is read in `96_motion_24_27_3d.js` (`cruise37`). Guide `pipeline/h2/guide/car-interior.md`, regress set `cab37_check` (the "37" in CAB37 / cab37 / cruise37 is that pass's tag, NOT motion 37)
- `99h_e018_v13b.js` (+ rig `97b_e018_v13b.js`): H2-E018 v13b items (2026-11-23, no motion level except two parts at motion ≥ 36) — mount pre hook / onJoints hook `v13b`: step `mag`, fire_axe `carry: "shoulder"` arm IK + free-arm gestures, the low-crawl axe drag marker `J._lc13b`, `drop` of any prop (OBJ `v13_drop`), OBJ `roll` (drum / cooler bottle, pusher bend), weapon light (OBJ `v13_wlight` + a motion-29 light along the beam), `PC25.LOAD.bench` (drawn through the one-line `sp.draw` hook in `96_motion_24_27_3d.js` draw25), smoke `area`. Guide `pipeline/h2/guide/cast-items.md` "H2-E018 v13b items", regress set `v13b_check`
- `99i_e018_fightfix.js`: H2-E018 v13 fight fixes (2026-11-23, no new motion level: bayonet `bayo` + `stage.fg_fx` opt-in at any level; the exact fixes only where the drawn result was wrong, at cast / shot motion ≥ 36 or `stage.fix18: true`) — `FIX18.afterAuto(S)` (one line in `mountShot` after `M33S.place`: bayonet thrusts `pose: "bayo"` / `auto` + bayonet → `bayo_thrust~x..y..a..` placed like motion 33 or `bayo_down~` by the ground step-in; pitchfork fend tines on the chest + fork step back; `z_on_top` targets `ground: false`; `look_far` kept through a go by an arm-1 layer), `FIX18.afterStrikes(S)` (one line right after `addStrikes`: a tiny go that left the striker facing away at the contact; a pin's hold follows from the landed spot in the landed pose), mount pre hook `fix18_bayo` (`auto` → `bayo`), frame hook `fix18_fgfx` (order 5: `stage.fg_fx` occluder jolt / rock transforms). Guides: fight-matrix.md "Bayonet thrusts", fight-variety.md "Motion 26" (pin hold + fork fend fix), set-pieces.md "Occluder jolts", fights-combat.md "H2-E018 v13 small fight fixes"; demo `episodes/H2-E018_teacher_zombie/h2/_demo/v13f_fight.json`
- `98_motion_31_export.js`: Motion 31 Atmospheric Depth Tint (`stage.atmos`) + `window.H2Stage` export (the handheld micro-drift `cam.handheld` was removed 2026-11-23, owner)

---

## 2. Hook Registry (`H2Stage.hooks`)

All engine pass lifecycle extensions register through the centralized `HOOKS` registry in `00_core_timeline.js` instead of wrapping `H2_E025.mount` or reassigning `actorJoints`:

- `HOOKS.onMount(name, { pre, post })`: `pre` runs LIFO (outer-to-inner), `post` runs FIFO (inner-to-outer), executed via `HOOKS.runMount(S)` inside `mountShot`.
- `HOOKS.onJoints(name, (A, st, t, depth, J) => J)`: post-processes `actorJointsCore`; returns a `prevFn(A, st, t, depth)` helper for passes that need the pre-hook joint chain.
- `HOOKS.onCam(name, (S, C, c, t, out) => void, order)`: modifies planned camera (`c.x`, `c.y`, `c.z`, `out.roll`) before clamping and corner-safe roll scaling.
- `HOOKS.onFrame(name, (S, t, z, cB28) => void, order)`: post-camera frame hooks (e.g. `10: m29_lights` → `20: m31_atmos` → `30: plx28_frame`).
- `HOOKS.onUnmount(name, (S) => void, order)`: GPU/DOM cleanup on LRU shot eviction (e.g. `plx28_dispose`).

Inspect live hook execution order at any time via `H2Stage.hooks.summary()`.

---

## 3. Verification Workflow

After any engine change:

1. **Bundle check**: `node pipeline/run.mjs h2-bundle --check`
2. **Node SVG regression check** (verifies additive zero-regression across motion levels):
   ```bash
   node pipeline/h2/regress.mjs compare --set e029_pre
   node pipeline/h2/regress.mjs compare --set m29_check
   ```
3. **Real-Chrome visual smoke test** (Playwright + local assets + WebGL `PLX28` + M29/M31 SVG filters + no-handheld / edge check on a combat shot + LRU backward-seek determinism):
   ```bash
   node pipeline/run.mjs h2-smoke
   ```
   It runs on the FROZEN fixture `pipeline/h2/fixtures/smoke/` (fixture.json + the plates it needs; 2026-11-23 — on the live H2-E018 another
   session's re-cut turned it red with no engine change). `--live [<ep>]` = the old mode, `--freeze [<ep>] [--parts <dir>] [--night <id> …]`
   re-makes the fixture (only on purpose, from a state that passes), `--engine <dir>` runs an older rig.js + stage.js (bisect: engine or data?).
