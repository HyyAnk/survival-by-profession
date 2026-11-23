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
