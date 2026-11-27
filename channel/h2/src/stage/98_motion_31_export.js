  // ---- motion 31 pass (stage, 2026-11-22): the VISUAL half is gone — only the cinema audio stays (J-cut / L-cut ambience across
  // scene cuts, pipeline/build.mjs). Nothing in the engine draws for motion 31 any more:
  //  1. (REMOVED 2026-11-23, owner: "bỏ tính năng làm mờ xa/gần") — the atmospheric depth tint (`stage.atmos`, filters `at31_*`,
  //     frame hook `m31_atmos`) that faded far actors / crowd members toward the plate's air colour is gone: no figure, crowd member
  //     or object is tinted, faded, desaturated or blurred for being far or near, at any motion level. A written `stage.atmos` /
  //     `atmos: false` is ignored (still valid).
  //  2. (REMOVED 2026-11-23, owner: "camera rung và nghiêng trong chiến đấu ... không hợp lý, bỏ") — the organic handheld micro-drift +
  //     micro-roll (`cam.handheld`) is gone: no shot shakes or tilts from it any more, at any motion level; a written `cam.handheld`
  //     (H2-E040's parts) is ignored. Camera shake stays only where a plan writes it (fx.shake / hitshake on collapses, cam.roll).
  window.H2Stage = { FIRE, DOWN, STRIKE, segment, mountShot, renderShot, scaleAt, OBJ, BIKE, TRACTOR, VEH, BOAT, TRAIN, CARRY, trainDebug, warp: H2R.warp, shotTimes, fireKind, hooks: HOOKS, PLX28 }; // warp: H2-E037 pass C4 (tools map a warped stage's clock); shotTimes / fireKind: pipeline/h2/foley.mjs (auto foley, 2026-11-22); PLX28: plate parallax diagnostics / tests (2026-11-27)