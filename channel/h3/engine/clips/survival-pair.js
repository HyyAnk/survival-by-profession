// Wave 7 (row 58) — restraint clips (zip-tie pair, bound stand/sit/walk, cuff-to-rail, untie) +
// missing floor/wall get-ups (`hug_knees_up`, `sit_wall_up`) (2026-12-11).
// Hand-keyed with `armTo`, `armAt`, `legsTo`, `body` (matching acting2.js) and `bakeGait` (gait.js).
import * as THREE from "../../vendor/three.module.js";
import { solveArm, solveLeg, ankleForPitch, dimsForRig, fkPose } from "../motion-ik.js";
import { qposeFromPose } from "../motion.js";
import { HUMAN_STAND as STAND } from "./human.js";
import { bakeGait } from "./gait.js";

const DV = dimsForRig(null);
const DD = dimsForRig("d");
const V = (a) => new THREE.Vector3(...a);
const _e = new THREE.Euler();
const X_AXIS = new THREE.Vector3(1, 0, 0);
const wrapPi = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
const r3 = (x) => Math.round(x * 1000) / 1000;
const smooth = (s) => (s <= 0 ? 0 : s >= 1 ? 1 : s * s * (3 - 2 * s));
const lerp = (a, b, t) => a + (b - a) * t;

function armTo(side, hand, pole, ref = side === "L" ? [0.05, 0, 0.12] : [0.05, 0, -0.12]) {
  const sh = side === "L" ? DV.shL : DV.shR;
  const s = solveArm(sh, V(hand), V(pole), DV.arm1, DV.arm2);
  _e.setFromQuaternion(s.q, "XYZ");
  const e1 = [_e.x, _e.y, _e.z];
  const e2 = [wrapPi(_e.x + Math.PI), wrapPi(Math.PI - _e.y), wrapPi(_e.z + Math.PI)];
  const dist = (e) => e.reduce((m, v, i) => m + wrapPi(v - ref[i]) ** 2, 0);
  const e = dist(e2) < dist(e1) ? e2 : e1;
  return { ["sh" + side]: e.map((v, i) => r3(ref[i] + wrapPi(v - ref[i]))), ["el" + side]: r3(s.elbow) };
}
const arms = (L, R) => ({ ...(L ? armTo("L", ...L) : {}), ...(R ? armTo("R", ...R) : {}) });

function toChest(pose, p, root = [0, 0]) {
  const F = fkPose(qposeFromPose(pose), DD);
  const v = V([p[0] - root[0], p[1], p[2] - root[1]]).sub(F.chestP).applyQuaternion(F.chestQ.clone().invert());
  return [v.x, v.y, v.z];
}
const armAt = (pose, side, p, pole, root) => armTo(side, toChest(pose, p, root), pole);

function legsTo(pelvisPos, pelvisRot, feet, toeOut = 0.1) {
  const Qp = new THREE.Quaternion().setFromEuler(_e.set(...pelvisRot, "XYZ"));
  const inv = Qp.clone().invert();
  const pose = {};
  for (const s of ["L", "R"]) {
    const sg = s === "L" ? 1 : -1;
    const hip = V([sg * DV.hipX, 0, 0]).applyQuaternion(Qp).add(V(pelvisPos));
    const f = feet[s];
    const kneeDir = f[4] ?? [Math.sin(sg * toeOut), 0, Math.cos(sg * toeOut)];
    const sol = solveLeg(hip, V([f[0], f[1], f[2]]), V(kneeDir), DV.legLen);
    _e.setFromQuaternion(inv.clone().multiply(sol.q), "XYZ");
    pose["hip" + s] = [r3(_e.x), r3(_e.y), r3(_e.z)];
    pose["knee" + s] = r3(sol.knee);
    pose["ankle" + s] = r3(ankleForPitch(sol.q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(X_AXIS, sol.knee)), f[3] ?? 0));
  }
  return pose;
}

const AH = DV.ankleH;
const FL = [0.155, AH, -0.013];
const FR = [-0.156, AH, -0.178];
const BOTH = { L: [[0, 1]], R: [[0, 1]] };
const STAND_ARMS = { shL: STAND.shL, elL: STAND.elL, shR: STAND.shR, elR: STAND.elR, wristL: [0, 0, 0], wristR: [0, 0, 0] };
const body = (pelvisPos, pelvisRot, spine, chest, head, feet = { L: FL, R: FR }, toeOut) => ({
  pelvisPos, pelvisRot, lowSpineRot: spine, upChestRot: chest, headRot: head, ...legsTo(pelvisPos, pelvisRot, feet, toeOut),
});

// Shared bound-wrist configuration (wrists together in front of belly, elbows slightly back/out)
// Keep both sleeve cuffs clear of the closed loops during pose changes.
const WRIST_X = 0.081;
const POLE_BOUND_L = [0.75, -0.85, -0.35];
const POLE_BOUND_R = [-0.75, -0.85, -0.35];
const boundArms = (dx = 0, dy = 0, dz = 0) => ({
  ...arms(
    [[WRIST_X + dx, -0.15 + dy, 0.24 + dz], POLE_BOUND_L],
    [[-WRIST_X + dx, -0.15 + dy, 0.24 + dz], POLE_BOUND_R]
  ),
  wristL: [0.12, -0.38, 0.22],
  wristR: [0.12, 0.38, -0.22],
});

// -------------------------------------------------------------------------------------------------------------------
// 1. Pair: `zip_tie_wrists` (tier) + `zip_tied` (tied one)
//    Placed like `hand_over` / `take_from` (same t0, facing each other at fixed gap 0.85 x scale).
// -------------------------------------------------------------------------------------------------------------------
const ZT_GAP = 0.85;
const ZT_WORLD_Y = 0.830; // where the tied wrists meet in the middle (Rig D figure units -> ~0.86 m)
const ZT_WORLD_Z_TIE = ZT_GAP - 0.27; // = 0.58 in tier's actor frame (tied person's wrists sit at z = 0.27)

const tierBody = (k, leanExtra = 0) =>
  body(
    [0, 0.862 - 0.01 * k, lerp(0, 0.03, k)],
    [lerp(0.03, 0.08, k), 0, 0],
    [lerp(0.04, 0.14 + leanExtra, k), 0, 0],
    [lerp(0.03, 0.10 + leanExtra, k), 0, 0],
    [lerp(-0.05, 0.24, k), 0, 0]
  );

const tierAt = (k, lx, rx, dy = 0, dz = 0, leanExtra = 0) => {
  const b = tierBody(k, leanExtra);
  return {
    ...b,
    ...STAND_ARMS,
    ...armAt(b, "L", [lx, ZT_WORLD_Y + dy, ZT_WORLD_Z_TIE + dz], [0.7, -0.8, -0.2]),
    ...armAt(b, "R", [rx, ZT_WORLD_Y + dy, ZT_WORLD_Z_TIE + dz], [-0.7, -0.8, -0.2]),
    wristL: [0.2, -0.2, 0.2],
    wristR: [0.2, 0.2, -0.2],
  };
};

const zipTieWrists = {
  name: "zip_tie_wrists",
  label: "Trói cổ tay bằng dây rút (người trói)",
  kind: "oneshot",
  stand: true,
  dur: 2.6,
  base: STAND,
  contacts: BOTH,
  expr: "focused",
  handover: { gap: ZT_GAP, at: 0.65 },
  grab: { u: 0.25, hand: "R" },
  release: { u: 0.82, hand: "R" },
  hands: [[0, "open"], [0.20, "pinch"], [0.55, "grip"], [0.82, "open"]],
  events: [
    { u: 0.25, name: "zip_wrap" },
    { u: 0.65, name: "zip_cinch" },
    { u: 0.82, name: "release" },
  ],
  keys: [
    { u: 0, pose: { ...STAND, ...STAND_ARMS } },
    // reach in, wrap the tie around both wrists
    { u: 0.25, ease: "inOut", pose: tierAt(1, 0.055, -0.055, 0.0, 0.01) },
    { u: 0.42, ease: "inOut", pose: tierAt(1, 0.035, -0.045, 0.02, -0.01) },
    // thread & brace right hand to pull the tail tight
    { u: 0.54, ease: "inOut", pose: tierAt(1, 0.04, -0.05, -0.01, 0.0) },
    // sharp cinch pull back
    { u: 0.65, ease: "out", pose: tierAt(1, 0.04, -0.14, 0.03, -0.11, -0.04) },
    // let go cleanly
    { u: 0.82, ease: "inOut", pose: tierAt(0.5, 0.08, -0.10, -0.08, -0.14) },
    { u: 1, ease: "inOut", pose: { ...STAND, ...STAND_ARMS } },
  ],
};

const BOUND_STAND_BASE = {
  ...body([0, 0.862, 0], [0.03, 0, 0], [0.05, 0, 0], [0.04, 0, 0], [0.04, 0, 0]),
  ...boundArms(),
};

const tiedBring = (k, dy = 0, dz = 0) => {
  const b = body([0, 0.862, lerp(0, 0.015 * k, 1)], [0.03, 0, 0], [lerp(0.04, 0.06, k), 0, 0], [lerp(0.03, 0.05, k), 0, 0], [lerp(-0.05, 0.16, k), 0, 0]);
  return {
    ...b,
    ...arms(
      [[lerp(0.18, WRIST_X, k), lerp(-0.28, -0.14 + dy, k), lerp(0.05, 0.245 + dz, k)], POLE_BOUND_L],
      [[lerp(-0.18, -WRIST_X, k), lerp(-0.28, -0.14 + dy, k), lerp(0.05, 0.245 + dz, k)], POLE_BOUND_R]
    ),
    wristL: [0.12 * k, -0.38 * k, 0.22 * k],
    wristR: [0.12 * k, 0.38 * k, -0.22 * k],
  };
};

const zipTied = {
  name: "zip_tied",
  label: "Bị trói cổ tay bằng dây rút",
  kind: "oneshot",
  stand: true,
  dur: 2.6,
  base: STAND,
  then: "bound_stand",
  contacts: BOTH,
  expr: [[0, "grim"], [0.65, "surprised"], [0.85, "grim"]],
  handover: { gap: ZT_GAP, at: 0.65 },
  hands: [[0, "open"], [0.25, "grip"]],
  events: [{ u: 0.25, name: "zip_wrap" }, { u: 0.65, name: "zip_cinch" }],
  keys: [
    { u: 0, pose: { ...STAND, ...STAND_ARMS } },
    { u: 0.25, ease: "inOut", pose: tiedBring(1, 0.0, 0.0) },
    { u: 0.54, pose: tiedBring(1, 0.0, 0.0) },
    // tugged slightly forward on the cinch
    { u: 0.65, ease: "out", pose: { ...tiedBring(1, 0.015, 0.025), upChestRot: [0.10, 0, 0], headRot: [0.22, 0, 0] } },
    { u: 0.84, ease: "inOut", pose: tiedBring(1, -0.01, -0.005) },
    { u: 1, pose: BOUND_STAND_BASE },
  ],
};

// -------------------------------------------------------------------------------------------------------------------
// 2. bound_stand — standing with wrists bound together in front
// -------------------------------------------------------------------------------------------------------------------
const boundStand = {
  name: "bound_stand",
  label: "Đứng bị trói hai cổ tay",
  kind: "pose",
  stand: true,
  dur: 4.4,
  base: BOUND_STAND_BASE,
  contacts: BOTH,
  expr: "grim",
  hands: "grip",
  keys: [
    { u: 0, pose: { pelvisPos: [0, 0.862, 0], headRot: [0.04, 0, 0], ...boundArms(0, 0, 0) } },
    { u: 0.28, ease: "inOut", pose: { pelvisPos: [0.010, 0.860, 0], headRot: [0.02, 0.26, 0], ...boundArms(0.01, 0.012, 0.006) } },
    { u: 0.55, ease: "inOut", pose: { pelvisPos: [0, 0.863, 0], headRot: [0.08, 0.02, 0], ...boundArms(0, -0.005, 0) } },
    { u: 0.80, ease: "inOut", pose: { pelvisPos: [-0.010, 0.860, 0], headRot: [0.02, -0.24, 0], ...boundArms(-0.01, 0.01, 0.005) } },
  ],
};

// -------------------------------------------------------------------------------------------------------------------
// 3. bound_sit — seated on chair with wrists bound together over the lap (no backrest clipping)
// -------------------------------------------------------------------------------------------------------------------
const BOUND_SIT_ARMS = (dy = 0, dz = 0) => ({
  ...arms(
    [[WRIST_X, -0.145 + dy, 0.28 + dz], POLE_BOUND_L],
    [[-WRIST_X, -0.145 + dy, 0.28 + dz], POLE_BOUND_R]
  ),
  wristL: [0.16, -0.35, 0.22],
  wristR: [0.16, 0.35, -0.22],
});
const BOUND_SIT_BASE = {
  pelvisPos: [0, 0.575, -0.39],
  pelvisRot: [-0.06, 0, 0],
  lowSpineRot: [0.16, 0, 0],
  upChestRot: [0.12, 0, 0],
  headRot: [0.16, 0, 0],
  hipL: [-1.38, -0.06, 0.12],
  kneeL: 1.38,
  ankleL: 0.0,
  hipR: [-1.38, 0.06, -0.12],
  kneeR: 1.38,
  ankleR: 0.0,
  ...BOUND_SIT_ARMS(),
};
const boundSit = {
  name: "bound_sit",
  label: "Ngồi bị trói hai cổ tay",
  kind: "pose",
  dur: 4.8,
  base: BOUND_SIT_BASE,
  contacts: BOTH,
  expr: "grim",
  hands: "grip",
  keys: [
    { u: 0, pose: { upChestRot: [0.12, 0, 0], headRot: [0.16, 0, 0], ...BOUND_SIT_ARMS(0, 0) } },
    { u: 0.35, ease: "inOut", pose: { upChestRot: [0.14, 0.05, 0], headRot: [0.10, 0.24, 0], ...BOUND_SIT_ARMS(0.015, 0.01) } },
    { u: 0.72, ease: "inOut", pose: { upChestRot: [0.11, -0.04, 0], headRot: [0.18, -0.20, 0], ...BOUND_SIT_ARMS(-0.005, 0) } },
  ],
};

// -------------------------------------------------------------------------------------------------------------------
// 4. bound_walk — careful gait with wrists bound together in front (via bakeGait)
// -------------------------------------------------------------------------------------------------------------------
const boundWalk = bakeGait({
  name: "bound_walk",
  label: "Đi bộ khi bị trói tay",
  period: 1.15,
  stride: 0.98,
  duty: 0.64,
  stepH: 0.065,
  stepW: 0.09,
  toeOut: 0.11,
  pelvisH: 0.84,
  bob: 0.012,
  sway: 0.022,
  pelvisYaw: 0.05,
  pelvisRoll: 0.028,
  lean: 0.10,
  chestYaw: 0.03,
  armBias: 0,
  armSwing: 0,
  elbow: 0.3,
  armOut: 0.1,
  heelStrike: 0.22,
  toeOff: 0.48,
  expr: "grim",
  hands: "grip",
  upper: (_ph, { twist, roll, c1 }) => ({
    ...boundArms(0, 0.008 * c1, 0),
    lowSpineRot: [0.05, twist * 0.4, -roll * 0.5],
    upChestRot: [0.04, twist * 0.4, -roll * 0.35],
    headRot: [0.04, -twist * 0.3, 0],
  }),
});

// -------------------------------------------------------------------------------------------------------------------
// 5. cuff_to_rail — right wrist cuffed/zip-tied to a waist-high rail/pipe on the actor's right-front side.
//    `armAt` anchors the right wrist at `RAIL_POS` in actor space across all keyframes.
// -------------------------------------------------------------------------------------------------------------------
const RAIL_POS = [-0.36, 0.96, 0.16];
const cuffKey = (sx, sz, tug = 0, look = 0, lean = 0) => {
  const b = body(
    [sx, 0.86, sz],
    [0.04, -0.08 + tug * 0.12, -0.04],
    [0.06 + lean * 0.45, -0.06 + tug * 0.15, -0.05],
    [0.05 + lean * 0.55, -0.06 + tug * 0.15, -0.04],
    [0.04, look, 0.03]
  );
  return {
    ...b,
    ...armTo("L", [0.16 - tug * 0.18, -0.18 + tug * 0.16, 0.14 + tug * 0.1], [0.7, -0.8, -0.3]),
    ...armAt(b, "R", RAIL_POS, [-0.8, -0.7, -0.3]),
    wristL: [0.1, 0, -0.1],
    wristR: [0.2, 0.4, 0],
  };
};
const CUFF_BASE = cuffKey(0, 0, 0, 0);
const cuffToRail = {
  name: "cuff_to_rail",
  label: "Bị còng / trói tay vào lan can",
  kind: "pose",
  stand: true,
  dur: 4.2,
  base: CUFF_BASE,
  contacts: BOTH,
  expr: "grim",
  hands: { L: "open", R: "grip" },
  rail: { hand: "R", pos: RAIL_POS },
  events: [{ u: 0.36, name: "chain_tug" }],
  keys: [
    { u: 0, pose: cuffKey(0, 0, 0, -0.15) },
    { u: 0.25, ease: "inOut", pose: cuffKey(0.03, 0.01, 0.5, -0.25) },
    { u: 0.40, ease: "out", pose: cuffKey(0.055, -0.01, 1.0, -0.32) },
    { u: 0.62, ease: "inOut", pose: cuffKey(0.01, 0.0, 0.2, 0.18) },
    { u: 0.84, ease: "inOut", pose: cuffKey(-0.005, 0.0, 0.0, -0.05) },
  ],
};

// -------------------------------------------------------------------------------------------------------------------
// 6. untie — cutting / untying a restraint (paired spacing matching `zip_tie_wrists`, or standalone facing bound prop)
// -------------------------------------------------------------------------------------------------------------------
const untieAt = (k, lx, rx, dy = 0, dz = 0) => {
  const b = tierBody(k);
  return {
    ...b,
    ...STAND_ARMS,
    ...armAt(b, "L", [lx, ZT_WORLD_Y + dy, ZT_WORLD_Z_TIE + dz], [0.7, -0.8, -0.2]),
    ...armAt(b, "R", [rx, ZT_WORLD_Y + dy, ZT_WORLD_Z_TIE + dz], [-0.7, -0.8, -0.2]),
    wristL: [0.2, -0.2, 0.15],
    wristR: [0.2, 0.2, -0.15],
  };
};
const untie = {
  name: "untie",
  label: "Cắt / tháo dây trói",
  kind: "oneshot",
  stand: true,
  dur: 2.2,
  base: STAND,
  contacts: BOTH,
  expr: "focused",
  handover: { gap: ZT_GAP, at: 0.70 },
  grab: { u: 0.22, hand: "R" },
  release: { u: 0.70, hand: "R" },
  hands: [[0, "open"], [0.20, "pinch"], [0.72, "open"]],
  events: [
    { u: 0.25, name: "untie_work" },
    { u: 0.70, name: "untie_snap" },
  ],
  keys: [
    { u: 0, pose: { ...STAND, ...STAND_ARMS } },
    { u: 0.22, ease: "inOut", pose: untieAt(1, 0.045, -0.045, 0.0, 0.0) },
    { u: 0.36, ease: "inOut", pose: untieAt(1, 0.055, -0.030, 0.015, -0.015) },
    { u: 0.50, ease: "inOut", pose: untieAt(1, 0.040, -0.060, -0.01, 0.01) },
    { u: 0.62, ease: "inOut", pose: untieAt(1, 0.050, -0.035, 0.015, -0.01) },
    // snap / free
    { u: 0.72, ease: "out", pose: untieAt(0.85, 0.13, -0.13, 0.01, -0.05) },
    { u: 1, ease: "inOut", pose: { ...STAND, ...STAND_ARMS } },
  ],
};

// -------------------------------------------------------------------------------------------------------------------
// 7. hug_knees_up — get-up from `hug_knees` (acting2.js) to `STAND`
// -------------------------------------------------------------------------------------------------------------------
const HUG_FEET = { L: [0.06, AH, -0.12, 0.2], R: [-0.06, AH, -0.12, 0.2] };
const HUG_START = (() => {
  const b = { ...body([0, 0.19, -0.42], [-0.3, 0, 0], [0.58, 0, 0], [0.38, 0, 0], [0.3, 0, 0], HUG_FEET, -0.08), groundK: 1, shadowScale: 1.3 };
  const F = fkPose(qposeFromPose(b), DD);
  const sh = (s) => F["kn" + s + "P"].clone().lerp(F["an" + s + "P"], 0.22);
  const mid = sh("L").clone().add(sh("R")).multiplyScalar(0.5);
  return {
    ...b,
    ...armAt(b, "L", [mid.x - 0.04, mid.y, mid.z + 0.1], [1, -0.2, 0.2]),
    ...armAt(b, "R", [mid.x + 0.04, mid.y + 0.02, mid.z + 0.1], [-1, -0.2, 0.2]),
    wristL: [0, 0.4, -0.6],
    wristR: [0, -0.4, 0.6],
  };
})();

const SQUAT_FEET = { L: [0.15, AH, -0.02], R: [-0.15, AH, -0.08] };
const hugKneesUp = {
  name: "hug_knees_up",
  label: "Đứng dậy từ ngồi ôm gối",
  kind: "oneshot",
  dur: 1.75,
  base: HUG_START,
  previewFrom: "hug_knees",
  contacts: { L: [[0.42, 1]], R: [[0.42, 0.72], [0.92, 1]] },
  expr: "sad",
  hands: [[0, "grip"], [0.15, "flat"], [0.60, "open"]],
  events: [{ u: 0.46, name: "push_up" }],
  keys: [
    { u: 0, pose: { ...HUG_START } },
    // unwrap arms, plant right palm behind hip to push off floor
    {
      u: 0.22,
      ease: "inOut",
      pose: {
        ...body([0, 0.20, -0.36], [-0.08, 0.1, 0], [0.42, 0.08, 0], [0.24, 0, 0], [-0.1, 0, 0], { L: [0.12, AH, -0.05], R: [-0.12, AH, -0.08] }, 0.15),
        ...arms([[0.16, -0.06, 0.34], [1, -0.4, 0]], [[-0.22, -0.44, -0.08], [-1, 0, 0.5]]),
        groundK: 1,
        shadowScale: 1.2,
      },
    },
    // rock forward over feet into a squat
    {
      u: 0.48,
      ease: "inOut",
      pose: {
        ...body([0, 0.47, -0.10], [0.42, 0, 0], [0.22, 0, 0], [0.12, 0, 0], [-0.36, 0, 0], SQUAT_FEET, 0.25),
        ...arms([[0.14, -0.26, 0.32], [1, -0.4, 0]], [[-0.14, -0.26, 0.32], [-1, -0.4, 0]]),
        groundK: 0,
        shadowScale: 1.1,
      },
    },
    // rise, right foot steps back toward FR
    {
      u: 0.80,
      ease: "inOut",
      pose: {
        ...body([0, 0.78, -0.02], [0.12, 0, 0], [0.08, 0, 0], [0.05, 0, 0], [-0.10, 0, 0], { L: FL, R: [-0.156, AH + 0.04, -0.14, 0.12] }, 0.12),
        ...STAND_ARMS,
        groundK: 0,
        shadowScale: 1,
      },
    },
    { u: 1, ease: "inOut", pose: { ...STAND, groundK: 0, shadowScale: 1 } },
  ],
};

// -------------------------------------------------------------------------------------------------------------------
// 8. sit_wall_up — get-up from `sit_wall` (acting2.js) to `STAND`
// -------------------------------------------------------------------------------------------------------------------
const WALL_Z = -0.42;
const WALL_FEET = { L: [0.13, AH, 0.03], R: [-0.13, AH, -0.02] };
const SIT_WALL_START = (() => {
  const b = { ...body([0, 0.19, WALL_Z + 0.105], [-0.25, 0, 0], [0.3, 0, 0], [0.145, 0, 0], [-0.12, 0, 0], WALL_FEET, 0.18), groundK: 1, shadowScale: 1.35 };
  const F = fkPose(qposeFromPose(b), DD);
  const over = (s) => {
    const k = F["kn" + s + "P"];
    return [k.x + (s === "L" ? -0.02 : 0.02), k.y + 0.12, k.z + 0.12];
  };
  return {
    ...b,
    ...armAt(b, "L", over("L"), [0.4, -0.6, 0.2]),
    ...armAt(b, "R", over("R"), [-0.4, -0.6, 0.2]),
    wristL: [0.9, 0, 0],
    wristR: [0.9, 0, 0],
  };
})();

const sitWallUp = {
  name: "sit_wall_up",
  label: "Đứng dậy từ ngồi dựa tường",
  kind: "oneshot",
  dur: 1.85,
  base: SIT_WALL_START,
  previewFrom: "sit_wall",
  wall: { z: WALL_Z },
  contacts: { L: [[0, 1]], R: [[0, 0.72], [0.92, 1]] },
  expr: "grim",
  hands: [[0, "open"], [0.15, "flat"], [0.62, "open"]],
  events: [{ u: 0.45, name: "push_up" }],
  keys: [
    { u: 0, pose: { ...SIT_WALL_START } },
    // lean forward off wall, plant right palm behind hip to heave hips forward over feet
    {
      u: 0.24,
      ease: "inOut",
      pose: {
        ...body([0, 0.24, WALL_Z + 0.14], [0.06, 0, 0], [0.42, 0, 0], [0.20, 0, 0], [-0.28, 0, 0], WALL_FEET, 0.18),
        ...arms([[0.16, -0.18, 0.34], [1, -0.4, 0]], [[-0.24, -0.44, -0.06], [-1, 0, 0.5]]),
        groundK: 0.6,
        shadowScale: 1.2,
      },
    },
    // crouch clear of the wall over planted feet
    {
      u: 0.48,
      ease: "inOut",
      pose: {
        ...body([0, 0.48, -0.14], [0.42, 0, 0], [0.22, 0, 0], [0.12, 0, 0], [-0.36, 0, 0], WALL_FEET, 0.2),
        ...arms([[0.14, -0.28, 0.30], [1, -0.4, 0]], [[-0.14, -0.28, 0.30], [-1, -0.4, 0]]),
        groundK: 0,
        shadowScale: 1.1,
      },
    },
    // stand up, stepping right foot cleanly back toward FR while left stays planted
    {
      u: 0.80,
      ease: "inOut",
      pose: {
        ...body([0, 0.83, -0.03], [0.08, 0, 0], [0.06, 0, 0], [0.04, 0, 0], [-0.08, 0, 0], { L: FL, R: [-0.156, AH + 0.04, -0.11, 0.10] }, 0.12),
        ...STAND_ARMS,
        groundK: 0,
        shadowScale: 1,
      },
    },
    { u: 1, ease: "inOut", pose: { ...STAND, groundK: 0, shadowScale: 1 } },
  ],
};

// Shared authoring poses for the matching restraint and release choreography.
export { armTo, boundArms, cuffKey, tierAt, untieAt };

export const SURVIVAL_PAIR_CLIPS = [
  zipTieWrists,
  zipTied,
  boundStand,
  boundSit,
  boundWalk,
  cuffToRail,
  untie,
  hugKneesUp,
  sitWallUp,
];
