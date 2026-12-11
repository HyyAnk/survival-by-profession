// Clips of the dead (proof set, wave 1). Same conventions as human.js.
// Content rules (docs/fight-rules.md): cartoon, never gory; a body hit only knocks the dead down — they get up;
// only a head hit kills (eyes closed, the body drops).
import { bakeGait } from "./gait.js";

// --- stance: hunched, weight uneven, one arm reaching
const STAND = {
  pelvisPos: [0, 0.835, 0], pelvisRot: [0.1, 0, 0.03], lowSpineRot: [0.14, 0, -0.04], upChestRot: [0.12, 0, -0.03], headRot: [-0.12, 0.08, 0.14],
  hipL: [-0.22, 0, 0.08], kneeL: 0.36, ankleL: -0.14, hipR: [0.0, 0.15, -0.1], kneeR: 0.32, ankleR: -0.32,
  shL: [-0.35, 0.1, 0.14], elL: -0.6, shR: [-0.62, -0.1, -0.12], elR: -0.4,
};
const BOTH = { L: [[0, 1]], R: [[0, 1]] };

const zIdle = {
  name: "z_idle", label: "Zombie đứng lắc lư", kind: "pose", dur: 3.7, base: STAND, contacts: BOTH, expr: "dead_snarl",
  keys: [
    { u: 0, pose: { pelvisPos: [0, 0.835, 0], lowSpineRot: [0.14, 0, -0.04], upChestRot: [0.12, 0, -0.03], shL: [-0.35, 0.1, 0.14], shR: [-0.62, -0.1, -0.12], elR: -0.4 } },
    { u: 0.3, pose: { pelvisPos: [0.02, 0.828, 0.008], lowSpineRot: [0.17, 0.05, -0.07], upChestRot: [0.15, 0.06, -0.05], shL: [-0.3, 0.1, 0.16] } },
    { u: 0.42, pose: { shR: [-0.72, -0.1, -0.1], elR: -0.3 } },
    { u: 0.62, pose: { pelvisPos: [-0.014, 0.838, -0.006], lowSpineRot: [0.12, -0.04, 0.0], upChestRot: [0.1, -0.05, 0.0], shL: [-0.4, 0.1, 0.13] } },
    { u: 0.78, pose: { shR: [-0.55, -0.1, -0.13], elR: -0.48 } },
  ],
};

// --- gaits
const zShamble = bakeGait({
  name: "z_shamble", label: "Zombie lê bước", period: 1.3, stride: 0.8, duty: 0.68, stepH: 0.05, stepW: 0.11, toeOut: 0.16,
  pelvisH: 0.832, bob: 0.012, sway: 0.046, lurch: 0.012, pelvisYaw: 0.12, pelvisRoll: 0.06, lean: 0.25, chestYaw: 0.05,
  armSwing: 0, elbow: 0.5, heelStrike: 0.12, toeOff: 0.4, phaseR: 0.54,
  R: { stepH: 0.012, toeOff: 0.3, heelStrike: 0, stepW: 0.13, toeOut: 0.32, swingPitch: 0.42 }, // the right foot drags — on its toe, heel up
  expr: "dead_snarl",
  upper: (ph, { side, a, roll, lean }) => ({
    lowSpineRot: [lean * 0.3, 0.05 * a, -roll * 0.2 - 0.05 + 0.05 * side],
    upChestRot: [lean * 0.25, 0.06 * a, -0.04 + 0.07 * side],
    headRot: [-lean * 0.55, 0.06, 0.16 - 0.05 * side],
    shL: [-0.38 + 0.1 * a, 0.1, 0.14], elL: -0.58 - 0.06 * a,
    shR: [-0.7 - 0.08 * a, -0.1, -0.11], elR: -0.36 + 0.07 * a,
  }),
});
const zRun = bakeGait({
  name: "z_run", label: "Zombie chạy", period: 0.6, stride: 2.1, duty: 0.4, zBias: -0.08, stepH: 0.17, humpSkew: 0.65, stepW: 0.09, toeOut: 0.14,
  pelvisH: 0.775, bob: -0.03, sway: 0.035, pelvisYaw: 0.2, pelvisRoll: 0.06, lean: 0.42, chestYaw: 0.1,
  armSwing: 0, elbow: 0.4, heelStrike: 0.04, toeOff: 0.7,
  expr: "bite_open", hands: "reach",
  // both arms thrown forward, clawing in turn; the head forced up out of the lean
  upper: (ph, { a, roll, lean, twist }) => ({
    lowSpineRot: [lean * 0.3, twist, -roll * 0.5],
    upChestRot: [lean * 0.22, twist, -roll * 0.3 + 0.05 * a],
    headRot: [-lean * 0.95, -0.06 * a, 0.12],
    shL: [-1.32 + 0.28 * a, 0.12, 0.2], elL: -0.42 - 0.2 * a,
    shR: [-1.4 - 0.28 * a, -0.12, -0.22], elR: -0.38 + 0.2 * a,
  }),
});

// --- the owner's paces (2026-12-09, engine/pace.js: 100 % = a person's walk)
// nothing stirs it: it drifts about, a foot at a time, arms hanging, the head lolling — 20 %
const zWander = bakeGait({
  name: "z_wander", label: "Zombie lững thững (không bị kích thích)", period: 1.7, stride: 0.44, duty: 0.74, stepH: 0.03, stepW: 0.12, toeOut: 0.18,
  pelvisH: 0.834, bob: 0.008, sway: 0.055, lurch: 0.008, pelvisYaw: 0.08, pelvisRoll: 0.05, lean: 0.2, chestYaw: 0.04,
  armSwing: 0, elbow: 0.5, heelStrike: 0.06, toeOff: 0.25, phaseR: 0.55,
  R: { stepH: 0.008, toeOff: 0.2, heelStrike: 0, stepW: 0.13, toeOut: 0.32, swingPitch: 0.3 },
  expr: "dead_snarl",
  upper: (ph, { side, a, roll, lean }) => ({
    lowSpineRot: [lean * 0.3, 0.04 * a, -roll * 0.2 - 0.05 + 0.05 * side],
    upChestRot: [lean * 0.3, 0.05 * a, -0.04 + 0.06 * side],
    headRot: [0.1 - lean * 0.2, 0.1 * a, 0.2 - 0.06 * side],
    shL: [-0.12 + 0.05 * a, 0.05, 0.1], elL: -0.3,
    shR: [-0.2 - 0.05 * a, -0.05, -0.1], elR: -0.25,
  }),
});
// what stirred it is THERE: it goes at it as fast as it can — a fast, heavy lurch on stiff legs, both arms out. NOT a run:
// one foot is always on the ground — 160 %, faster than a person who walks, slower than one who runs
const zChase = bakeGait({
  name: "z_chase", label: "Zombie đuổi (lao bước nhanh, không chạy)", period: 0.62, stride: 1.284, duty: 0.54, stepH: 0.09, stepW: 0.1, toeOut: 0.15,
  pelvisH: 0.8, bob: 0.02, sway: 0.04, lurch: 0.02, pelvisYaw: 0.18, pelvisRoll: 0.07, lean: 0.34, chestYaw: 0.08,
  armSwing: 0, elbow: 0.4, heelStrike: 0.1, toeOff: 0.55, phaseR: 0.53,
  R: { stepH: 0.05, toeOff: 0.42, stepW: 0.12, toeOut: 0.28 },
  expr: "bite_open", hands: "reach",
  upper: (ph, { a, roll, lean, twist }) => ({
    lowSpineRot: [lean * 0.3, twist, -roll * 0.5],
    upChestRot: [lean * 0.24, twist, -roll * 0.3 + 0.06 * a],
    headRot: [-lean * 0.9, -0.06 * a, 0.14],
    shL: [-1.2 + 0.22 * a, 0.12, 0.2], elL: -0.45 - 0.18 * a,
    shR: [-1.32 - 0.22 * a, -0.12, -0.22], elR: -0.4 + 0.18 * a,
  }),
});

// wounded / shot in the torso: uneven limp, right leg drags, torso hunched toward the hurt side (~72 % of walk)
const zLimp = bakeGait({
  name: "z_limp", label: "Zombie đi tập tễnh (bị thương)", period: 0.92, stride: 0.85, duty: 0.68, stepH: 0.065, stepW: 0.115, toeOut: 0.15,
  pelvisH: 0.815, bob: 0.014, sway: 0.058, lurch: 0.032, pelvisYaw: 0.14, pelvisRoll: 0.09, lean: 0.36, chestYaw: 0.07,
  armSwing: 0, elbow: 0.45, heelStrike: 0.08, toeOff: 0.45, phaseR: 0.43,
  R: { stepH: 0.015, toeOff: 0.28, heelStrike: 0, stepW: 0.135, toeOut: 0.3, swingPitch: 0.35 },
  expr: "bite_open", hands: "claw",
  upper: (ph, { side, a, roll, lean }) => ({
    lowSpineRot: [lean * 0.32, 0.06 * a, -roll * 0.28 + 0.08],
    upChestRot: [lean * 0.26, 0.07 * a, -roll * 0.15 + 0.1],
    headRot: [-lean * 0.78, -0.05 * a, 0.16 - 0.04 * side],
    shL: [-0.95 + 0.14 * a, 0.1, 0.16], elL: -0.5 - 0.1 * a,
    shR: [-0.5 - 0.06 * a, -0.1, -0.14], elR: -0.85 + 0.05 * a,
  }),
});

// --- lunge to bite: load, leap, land on the prey, the head snaps in
const zLunge = {
  name: "z_lunge_bite", label: "Zombie lao tới cắn", kind: "oneshot", dur: 1.0, base: STAND, previewFrom: "z_run",
  root: [{ u: 0, z: 0 }, { u: 0.2, z: 0.16, ease: "in" }, { u: 0.62, z: 1.42 }, { u: 0.8, z: 1.6, ease: "out" }, { u: 1, z: 1.63, ease: "out" }],
  contacts: { L: [[0, 0.2], [0.66, 1]], R: [[0, 0.24], [0.7, 1]] },
  events: [{ u: 0.24, name: "leap" }, { u: 0.65, name: "land" }, { u: 0.8, name: "bite" }],
  expr: [[0, "dead_snarl"], [0.14, "bite_open"], [0.79, "bite_snap"], [0.87, "bite_open"], [0.94, "bite_snap"]],
  hands: [[0, "claw"], [0.2, "reach"], [0.74, "claw"]],
  keys: [
    { u: 0, pose: { ...STAND } },
    { u: 0.19, ease: "out", pose: {
      pelvisPos: [0, 0.66, -0.04], pelvisRot: [0.5, 0, 0], lowSpineRot: [0.25, 0, 0], upChestRot: [0.2, 0, 0], headRot: [-0.55, 0, 0.1],
      hipL: [-0.95, 0, 0.1], kneeL: 1.25, ankleL: -0.3, hipR: [-0.75, 0, -0.1], kneeR: 1.2, ankleR: -0.4,
      shL: [0.55, 0, 0.35], elL: -1.0, shR: [0.5, 0, -0.38], elR: -1.05,
    } },
    { u: 0.42, pose: {
      pelvisPos: [0, 0.99, 0], pelvisRot: [0.78, 0, 0.05], lowSpineRot: [0.08, 0, 0], upChestRot: [-0.06, 0, 0], headRot: [-0.78, 0, 0.08],
      hipL: [0.5, 0, 0.1], kneeL: 0.45, ankleL: 0.5, hipR: [0.15, 0, -0.12], kneeR: 1.05, ankleR: 0.5,
    } },
    { u: 0.38, ease: "inOut", pose: { shL: [-2.3, 0, 0.45], elL: -0.22, shR: [-2.35, 0, -0.48], elR: -0.25 } },
    { u: 0.56, pose: { shL: [-2.2, -0.2, 0.4], elL: -0.3, shR: [-2.2, 0.2, -0.42], elR: -0.3 } },
    { u: 0.66, pose: {
      pelvisPos: [0, 0.77, 0], pelvisRot: [0.26, 0, 0], lowSpineRot: [0.1, 0, 0], upChestRot: [0.04, 0, 0], headRot: [-0.5, 0, 0.1],
      hipL: [-0.9, 0, 0.12], kneeL: 0.9, ankleL: -0.3, hipR: [-0.3, 0, -0.12], kneeR: 0.75, ankleR: -0.5,
      shL: [-1.55, -0.5, 0.12], elL: -0.85, shR: [-1.5, 0.5, -0.12], elR: -0.9,
    } },
    // the bite: the face snaps IN at head height (the chest follows a little) — it never dips
    { u: 0.8, ease: "in", pose: { lowSpineRot: [0.14, 0, 0], upChestRot: [0.12, 0, 0], headRot: [-0.3, 0, 0.22], elL: -1.4, elR: -1.45, shL: [-1.4, -0.6, 0.1], shR: [-1.38, 0.6, -0.1] } },
    { u: 0.88, pose: { headRot: [-0.48, 0.1, 0.1] } },
    { u: 0.95, pose: { headRot: [-0.3, -0.08, 0.24] } },
    { u: 1, pose: {
      pelvisPos: [0, 0.79, 0], pelvisRot: [0.24, 0, 0], lowSpineRot: [0.12, 0, 0], upChestRot: [0.1, 0, 0],
      hipL: [-0.75, 0, 0.12], kneeL: 0.8, ankleL: -0.25, hipR: [-0.2, 0, -0.12], kneeR: 0.62, ankleR: -0.5,
    } },
  ],
};

// --- lying poses
const SUPINE = {
  pelvisPos: [0, 0.12, 0], pelvisRot: [-1.571, 0, 0.05], lowSpineRot: [0.06, 0, 0], upChestRot: [0.08, 0, 0], headRot: [0.1, 0.25, 0],
  hipL: [-0.08, 0, 0.18], kneeL: 0.14, ankleL: 0.5, hipR: [-0.22, 0, -0.25], kneeR: 0.5, ankleR: 0.4,
  shL: [0.04, 0, 0.95], elL: -0.14, shR: [0.05, 0, -1.1], elR: -0.2, groundK: 1,
};

// --- body hit: punched back, two stumbling steps, down on the back (it is not dead: z_getup_back follows)
const zKnockdown = {
  name: "z_knockdown_back", label: "Zombie trúng thân → ngã ngửa", kind: "oneshot", dur: 1.5, base: STAND, previewThen: "z_getup_back",
  root: [{ u: 0, z: 0 }, { u: 0.12, z: -0.2, ease: "out" }, { u: 0.45, z: -0.78 }, { u: 0.64, z: -0.98, ease: "out" }, { u: 1, z: -1.02, ease: "out" }],
  contacts: { L: [[0, 0.27]], R: [[0, 0.09], [0.2, 0.3]] },
  events: [{ u: 0.02, name: "hit" }, { u: 0.56, name: "hit_ground" }],
  expr: [[0, "bite_open"], [0.5, "dead_snarl"]],
  keys: [
    { u: 0, pose: { ...STAND, groundK: 0 } },
    { u: 0.07, ease: "out", pose: {
      pelvisRot: [-0.06, 0.1, 0], lowSpineRot: [-0.2, 0.15, 0], upChestRot: [-0.36, 0.25, 0], headRot: [0.32, 0, 0],
      shL: [-0.95, 0, 0.3], elL: -0.4, shR: [-1.05, 0, -0.36], elR: -0.4,
    } },
    { u: 0.22, pose: {
      pelvisPos: [0, 0.8, 0], pelvisRot: [-0.2, 0, 0.05], lowSpineRot: [-0.16, 0, 0], upChestRot: [-0.3, 0, 0], headRot: [0.1, 0, 0],
      hipL: [-0.5, 0, 0.1], kneeL: 0.15, ankleL: 0.1, hipR: [0.35, 0, -0.1], kneeR: 0.7, ankleR: 0,
      shL: [-1.6, 0, 0.6], elL: -0.35, shR: [-0.4, 0, -0.9], elR: -0.5,
    } },
    { u: 0.38, pose: {
      pelvisPos: [0, 0.62, 0], pelvisRot: [-0.75, 0, 0.08], lowSpineRot: [0.1, 0, 0], upChestRot: [-0.1, 0, 0], headRot: [0.35, 0, 0],
      hipL: [-1.0, 0, 0.12], kneeL: 0.5, hipR: [-0.5, 0, -0.1], kneeR: 0.9,
      shL: [-1.9, 0, 0.5], shR: [-1.7, 0, -0.6], groundK: 0,
    } },
    { u: 0.55, ease: "in", pose: {
      pelvisPos: [0, 0.2, 0], pelvisRot: [-1.1, 0, 0.05], lowSpineRot: [0.25, 0, 0], upChestRot: [0.2, 0, 0], headRot: [0.4, 0, 0],
      hipL: [-1.3, 0, 0.12], kneeL: 0.9, ankleL: 0.2, hipR: [-1.2, 0, -0.12], kneeR: 0.95, ankleR: 0.2, groundK: 0.7,
    } },
    { u: 0.68, pose: {
      pelvisPos: [0, 0.12, 0], pelvisRot: [-1.571, 0, 0.06], lowSpineRot: [0.06, 0, 0], upChestRot: [0.06, 0, 0], headRot: [0.12, 0, 0],
      hipL: [-0.9, 0, 0.15], kneeL: 0.5, hipR: [-0.7, 0, -0.15], kneeR: 0.7,
      shL: [-0.5, 0, 1.2], elL: -0.3, shR: [-0.4, 0, -1.3], elR: -0.4, groundK: 1,
    } },
    { u: 0.83, pose: { hipL: [-0.2, 0, 0.2], kneeL: 0.3, hipR: [-0.35, 0, -0.22], kneeR: 0.65, headRot: [0.32, 0.1, 0], shL: [-0.1, 0, 1.05], shR: [-0.05, 0, -1.2] } },
    { u: 1, pose: { ...SUPINE } },
  ],
};

// --- up again from the back: sits up stiff as a board, tucks the feet, hauls itself onto them
const zGetup = {
  name: "z_getup_back", label: "Zombie đứng dậy (từ nằm ngửa)", kind: "oneshot", dur: 2.1, base: SUPINE, previewFrom: "z_knockdown_back",
  root: [{ u: 0.3, z: 0 }, { u: 0.6, z: 0.2, ease: "inOut" }, { u: 1, z: 0.3, ease: "inOut" }],
  contacts: { L: [[0.52, 1]], R: [[0.56, 1]] },
  events: [{ u: 0.3, name: "sit_up" }, { u: 0.9, name: "on_feet" }],
  expr: [[0, "dead_snarl"], [0.25, "bite_open"], [0.8, "dead_snarl"]],
  keys: [
    { u: 0, pose: { ...SUPINE } },
    { u: 0.12, pose: { headRot: [0.5, -0.2, 0], shL: [-0.5, 0, 0.5], elL: -0.9, shR: [-0.45, 0, -0.55], elR: -1.0, hipR: [-0.5, 0, -0.2], kneeR: 0.9 } },
    { u: 0.32, pose: {
      pelvisPos: [0, 0.13, 0], pelvisRot: [-0.45, 0, 0], lowSpineRot: [0.25, 0, 0], upChestRot: [0.3, 0, 0], headRot: [0.1, 0, 0.12],
      hipL: [-1.25, 0, 0.15], kneeL: 0.5, ankleL: 0.2, hipR: [-1.3, 0, -0.15], kneeR: 0.75, ankleR: 0.2,
      shL: [0.3, 0, 0.3], elL: -0.2, shR: [0.3, 0, -0.3], elR: -0.2, groundK: 1,
    } },
    { u: 0.52, pose: {
      pelvisPos: [0, 0.22, 0], pelvisRot: [0.25, 0, 0], lowSpineRot: [0.3, 0, 0], upChestRot: [0.3, 0, 0], headRot: [-0.3, 0, 0.1],
      hipL: [-2.0, 0, 0.2], kneeL: 2.15, ankleL: -0.35, hipR: [-1.95, 0, -0.2], kneeR: 2.1, ankleR: -0.3,
      shL: [-0.9, 0, 0.2], elL: -0.3, shR: [-0.95, 0, -0.2], elR: -0.3, groundK: 0.25,
    } },
    { u: 0.68, pose: {
      pelvisPos: [0, 0.46, 0], pelvisRot: [0.7, 0, 0.05], lowSpineRot: [0.25, 0, 0], upChestRot: [0.2, 0, 0], headRot: [-0.5, 0, 0.1],
      hipL: [-1.9, 0, 0.18], kneeL: 1.5, ankleL: -0.3, hipR: [-1.8, 0, -0.18], kneeR: 1.45, ankleR: -0.3,
      shL: [-0.7, 0, 0.15], elL: -0.4, shR: [-0.75, 0, -0.15], elR: -0.4, groundK: 0,
    } },
    { u: 0.86, pose: {
      pelvisPos: [0, 0.74, 0], pelvisRot: [0.36, 0, 0.04], lowSpineRot: [0.2, 0, -0.03], upChestRot: [0.2, 0, -0.03], headRot: [-0.28, 0.05, 0.12],
      hipL: [-0.75, 0, 0.1], kneeL: 0.72, ankleL: -0.2, hipR: [-0.5, 0.1, -0.1], kneeR: 0.62, ankleR: -0.3,
      shL: [-0.45, 0.1, 0.14], elL: -0.5, shR: [-0.7, -0.1, -0.12], elR: -0.4,
    } },
    { u: 1, pose: { ...STAND, groundK: 0 } },
  ],
};

// --- head shot 1: stiff as a felled tree, straight over backwards
const zDeadBack = {
  name: "z_dead_back", label: "Zombie trúng đầu → đổ ngửa (cứng đờ)", kind: "oneshot", dur: 1.15, base: STAND,
  fallFor: { thrust: 1, push: 1, side: 2, back: 2, up: 2, down: 5 },
  root: [{ u: 0.06, z: 0 }, { u: 0.5, z: -0.4, ease: "in" }, { u: 0.64, z: -0.56 }, { u: 1, z: -0.6, ease: "out" }],
  contacts: { L: [[0, 0.44]], R: [[0, 0.44]] },
  events: [{ u: 0.02, name: "head_hit" }, { u: 0.62, name: "hit_ground" }],
  expr: [[0, "bite_open"], [0.05, "dead_closed"]], hands: [[0, "claw"], [0.05, "limp"]],
  keys: [
    { u: 0, pose: { ...STAND, groundK: 0 } },
    { u: 0.07, ease: "out", pose: { headRot: [-0.8, 0.1, 0.1], upChestRot: [-0.2, 0, 0], lowSpineRot: [-0.1, 0, 0], shL: [-0.75, 0, 0.4], elL: -0.6, shR: [-0.85, 0, -0.45], elR: -0.6 } },
    { u: 0.3, pose: {
      pelvisPos: [0, 0.8, 0], pelvisRot: [-0.45, 0, 0.04], lowSpineRot: [-0.06, 0, 0], upChestRot: [-0.12, 0, 0], headRot: [-0.5, 0.1, 0.1],
      hipL: [0.08, 0, 0.06], kneeL: 0.06, ankleL: 0, hipR: [0.1, 0, -0.06], kneeR: 0.05, ankleR: 0,
      shL: [-0.95, 0, 0.8], elL: -0.3, shR: [-0.9, 0, -0.9], elR: -0.3,
    } },
    { u: 0.5, ease: "in", pose: { pelvisPos: [0, 0.5, 0], pelvisRot: [-1.05, 0, 0.05], hipL: [0.04, 0, 0.08], kneeL: 0.1, hipR: [0.06, 0, -0.08], kneeR: 0.08, headRot: [-0.3, 0.1, 0.1], groundK: 0 } },
    { u: 0.62, ease: "in", pose: {
      pelvisPos: [0, 0.12, 0], pelvisRot: [-1.571, 0, 0.04], lowSpineRot: [0.04, 0, 0], upChestRot: [0.05, 0, 0], headRot: [0.0, 0, 0],
      hipL: [-0.35, 0, 0.12], kneeL: 0.1, hipR: [-0.22, 0, -0.15], kneeR: 0.2,
      shL: [0.05, 0, 1.3], elL: -0.2, shR: [0.05, 0, -1.2], elR: -0.25, groundK: 1,
    } },
    { u: 0.74, pose: { pelvisPos: [0, 0.17, 0], hipL: [-0.2, 0, 0.14], hipR: [-0.12, 0, -0.18], headRot: [0.18, -0.2, 0], groundK: 0.6 } },
    { u: 1, pose: {
      pelvisPos: [0, 0.12, 0], pelvisRot: [-1.571, 0, 0.04], lowSpineRot: [0.05, 0, 0], upChestRot: [0.07, 0, 0], headRot: [0.06, -0.4, 0],
      hipL: [0.0, 0, 0.14], kneeL: 0.08, ankleL: 0.6, hipR: [-0.06, 0.1, -0.2], kneeR: 0.24, ankleR: 0.5,
      shL: [0.04, 0, 1.15], elL: -0.15, shR: [0.05, 0, -0.7], elR: -0.25, groundK: 1,
    } },
  ],
};

// --- head shot 2: the strings are cut — knees buckle, down onto them, then forward onto the face
const zDeadCrumple = {
  name: "z_dead_crumple", label: "Zombie trúng đầu → khuỵu gối, đổ sấp", kind: "oneshot", dur: 1.3, base: STAND,
  fallFor: { down: 1 },
  root: [{ u: 0.2, z: 0 }, { u: 0.42, z: 0.06, ease: "inOut" }, { u: 0.63, z: 0.34, ease: "in" }, { u: 0.74, z: 0.46 }, { u: 1, z: 0.48, ease: "out" }],
  contacts: { L: [[0, 0.16]], R: [[0, 0.16]] },
  events: [{ u: 0.02, name: "head_hit" }, { u: 0.33, name: "knees_ground" }, { u: 0.73, name: "hit_ground" }],
  expr: [[0, "bite_open"], [0.05, "dead_closed"]], hands: [[0, "claw"], [0.05, "limp"]],
  keys: [
    { u: 0, pose: { ...STAND, groundK: 0 } },
    { u: 0.07, ease: "out", pose: { headRot: [-0.55, 0, 0.15], upChestRot: [-0.12, 0, 0], shL: [-0.2, 0, 0.2], elL: -0.4, shR: [-0.3, 0, -0.2], elR: -0.35 } },
    { u: 0.32, ease: "in", pose: {
      pelvisPos: [0, 0.48, 0], pelvisRot: [0.1, 0, 0.06], lowSpineRot: [0.2, 0, 0], upChestRot: [0.25, 0, 0], headRot: [0.45, 0, 0.15],
      hipL: [-0.32, 0, 0.14], kneeL: 1.85, ankleL: 0.6, hipR: [-0.28, 0, -0.16], kneeR: 1.82, ankleR: 0.6,
      shL: [0.1, 0, 0.12], elL: -0.15, shR: [0.1, 0, -0.12], elR: -0.15, groundK: 0,
    } },
    { u: 0.38, pose: { pelvisPos: [0, 0.5, 0] } },
    { u: 0.46, pose: { pelvisPos: [0, 0.47, 0], pelvisRot: [0.36, 0, 0.07], upChestRot: [0.32, 0, 0], headRot: [0.5, 0, 0.15], hipL: [-0.5, 0, 0.14], hipR: [-0.48, 0, -0.16], shL: [-0.25, 0, 0.14], shR: [-0.2, 0, -0.14] } },
    { u: 0.63, ease: "in", pose: {
      pelvisPos: [0, 0.3, 0], pelvisRot: [1.0, 0, 0.08], lowSpineRot: [0.1, 0, 0], upChestRot: [0.1, 0, 0], headRot: [0.2, 0.2, 0.1],
      hipL: [-0.05, 0, 0.14], kneeL: 0.68, hipR: [0.0, 0, -0.16], kneeR: 0.62, shL: [-0.35, 0, 0.55], elL: -0.5, shR: [-0.3, 0, -0.5], elR: -0.4, groundK: 0.5,
    } },
    { u: 0.73, ease: "in", pose: {
      pelvisPos: [0, 0.12, 0], pelvisRot: [1.5, 0, 0.1], lowSpineRot: [-0.05, 0, 0], upChestRot: [-0.1, 0, 0], headRot: [-0.3, 0.6, 0],
      hipL: [0.0, 0, 0.1], kneeL: 0.9, ankleL: 0.7, hipR: [0.05, 0, -0.15], kneeR: 0.5, ankleR: 0.7,
      shL: [-0.06, 0, 1.0], elL: -0.15, shR: [-0.05, 0, -0.8], elR: -0.2, groundK: 1,
    } },
    { u: 0.86, pose: { kneeL: 0.45, kneeR: 0.62 } },
    { u: 1, pose: {
      pelvisPos: [0, 0.12, 0], pelvisRot: [1.571, 0, 0.12], lowSpineRot: [-0.05, 0, 0], upChestRot: [-0.1, 0, 0], headRot: [-0.3, 0.7, 0],
      hipL: [0.0, 0, 0.12], kneeL: 0.14, ankleL: 0.8, hipR: [0.04, 0, -0.2], kneeR: 0.32, ankleR: 0.8,
      shL: [-0.04, 0, 0.95], elL: -0.15, shR: [-0.03, 0, -0.55], elR: -0.2, groundK: 1,
    } },
  ],
};

// blinded / disoriented stumble: one arm shields/wipes the eyes, the other gropes ahead, head shaking
const zBlindStumble = bakeGait({
  name: "z_blind_stumble", label: "Zombie bị xịt mù mắt → loạng choạng quờ quạng", period: 1.24, stride: 0.58, duty: 0.68, stepH: 0.06, stepW: 0.13, toeOut: 0.22,
  pelvisH: 0.818, bob: 0.015, sway: 0.065, lurch: 0.024, pelvisYaw: 0.14, pelvisRoll: 0.08, lean: 0.22, chestYaw: 0.09,
  armSwing: 0, elbow: 0.45, heelStrike: 0.08, toeOff: 0.35, phaseR: 0.48,
  R: { stepH: 0.035, toeOff: 0.28, heelStrike: 0, stepW: 0.15, toeOut: 0.3, swingPitch: 0.3 },
  expr: "dead_blind", hands: "reach",
  upper: (ph, { side, a, roll, lean }) => ({
    lowSpineRot: [lean * 0.26, 0.08 * a, -roll * 0.28 + 0.06 * side],
    upChestRot: [lean * 0.22, 0.12 * a, -roll * 0.18 + 0.08 * side],
    headRot: [-0.18 - lean * 0.35, 0.34 * a, 0.18 - 0.14 * side],
    shL: [-1.42 + 0.12 * a, 0.45, 0.26], elL: -1.55 + 0.1 * a,
    shR: [-1.18 - 0.24 * a, -0.18 * a, -0.24 + 0.12 * side], elR: -0.45 + 0.18 * a,
  }),
});

export const ZOMBIE_CLIPS = [zIdle, zShamble, zWander, zChase, zLimp, zRun, zBlindStumble, zLunge, zKnockdown, zGetup, zDeadBack, zDeadCrumple];
export const ZOMBIE_STAND = STAND;
export const ZOMBIE_FALLS = { back: zDeadBack, crumple: zDeadCrumple };
