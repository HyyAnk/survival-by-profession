// Wave 7 survival life kit — search clips (docs/h3-wave7-survival-plan.md §2b rows 50–51).
// Row 50 (search furniture): open_drawer_low, open_drawer_mid, open_drawer_high, shut_drawer, shut_drawer_hip,
//                            rummage_drawer, open_cabinet, open_fridge, open_locker, search_shelf, check_under
// Row 51 (search things):    rummage_bag, stuff_bag, bag_on, bag_off, read_label, search_body, count_supplies
//
// Hand-keyed on rig D (`dimsForRig("d")`, scale ≈ 1.0379 m/unit) using `armTo` / `armAt` / `legsTo` so feet that
// must not move stay planted (drift 0) and hand heights match the real City Kit model handles in metres:
//   - furniture.mjs: filing_cabinet drawers at y = 0.185 / 0.495 / 0.805 / 1.115 m; desk drawer_1 at y = 0.615 m;
//                    table top at y = 0.75 m; wardrobe door_l/r handles at x = ±0.045, y = 1.02 m, z = 0.302 m;
//                    shop_shelf tiers at y = 0.54 / 0.94 / 1.28 / 1.62 m; bed clearance y = 0.14 m.
//   - appliances.mjs: fridge handle (`use`) at x = -0.285, y = 1.15 m, z = 0.39 m (hinge at x = +0.365).
//   - locker_safe.mjs: metal_locker handle (`use`) at x = +0.160, y = 0.940 m, z = 0.282 m (hinge at x = -0.222).
import * as THREE from "../../vendor/three.module.js";
import { solveArm, solveLeg, ankleForPitch, dimsForRig, fkPose } from "../motion-ik.js";
import { qposeFromPose } from "../motion.js";
import { HUMAN_STAND as STAND } from "./human.js";

const DV = dimsForRig(null); // authoring skeleton (arms, legs)
const DD = dimsForRig("d");  // rig D: real world scale & pelvis offset
const M = 1 / DD.scale;      // metres -> rig-D figure units
const V = (a) => new THREE.Vector3(...a);
const _e = new THREE.Euler();
const X_AXIS = new THREE.Vector3(1, 0, 0);
const wrapPi = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
const r3 = (x) => Math.round(x * 1000) / 1000;
const smooth = (s) => (s <= 0 ? 0 : s >= 1 ? 1 : s * s * (3 - 2 * s));
const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));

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

const rootAt = (root, u) => {
  let a = { u: 0, x: 0, z: 0 };
  for (const b of root) {
    if (u <= b.u) {
      const s = b.u - a.u < 1e-9 ? 1 : (u - a.u) / (b.u - a.u);
      const k = b.ease === "inOut" ? smooth(s) : s;
      return [lerp(a.x ?? 0, b.x ?? 0, k), lerp(a.z ?? 0, b.z ?? 0, k)];
    }
    a = b;
  }
  return [a.x ?? 0, a.z ?? 0];
};

const AH = DV.ankleH;
const FL = [0.155, AH, -0.013];
const FR = [-0.156, AH, -0.178];
const FEET = { L: FL, R: FR };
const BOTH = { L: [[0, 1]], R: [[0, 1]] };
const STAND_ARMS = { shL: STAND.shL, elL: STAND.elL, shR: STAND.shR, elR: STAND.elR, wristL: [0, 0, 0], wristR: [0, 0, 0] };

const body = (pelvisPos, pelvisRot, spine, chest, head, feet = FEET, toeOut) => ({
  pelvisPos, pelvisRot, lowSpineRot: spine, upChestRot: chest, headRot: head, ...legsTo(pelvisPos, pelvisRot, feet, toeOut),
});
const STAND_BODY = body([0, 0.862, 0], [0.03, 0, 0], [0.04, 0, 0], [0.03, 0, 0], [-0.05, 0, 0], FEET);

// ===================================================================================================================
// Row 50 — Search furniture
// ===================================================================================================================

// --- open_drawer_low: crouch down to a low drawer (y = 0.36 m, filing_cabinet lower drawers 0.185 / 0.495 m),
// grab handle, pull straight back 0.30 m, release, stand back up.
const LOW_DRAWER_Y = 0.36 * M;
const LOW_Z0 = 0.38 * M;
const LOW_Z1 = 0.10 * M;
const lowCrouchBody = (k, pull = 0) => {
  const py = lerp(0.862, 0.48, k);
  const pz = lerp(0, -0.14 - pull * 0.04, k);
  return body(
    [0, py, pz],
    [lerp(0.03, 0.48 - pull * 0.08, k), 0, 0],
    [lerp(0.04, 0.28 - pull * 0.05, k), lerp(0, -0.05, k), 0],
    [lerp(0.03, 0.18, k), lerp(0, -0.04, k), 0],
    [lerp(-0.05, -0.38, k), 0, 0],
    FEET,
    0.28,
  );
};
const openDrawerLow = {
  name: "open_drawer_low",
  label: "Mở ngăn kéo thấp",
  kind: "oneshot",
  stand: true,
  dur: 1.85,
  base: STAND_BODY,
  contacts: BOTH,
  expr: "focused",
  grab: { u: 0.34, hand: "R" },
  release: { u: 0.68, hand: "R" },
  hands: [[0, "open"], [0.30, "grab"], [0.70, "open"]],
  events: [{ u: 0.34, name: "grab" }, { u: 0.38, name: "drawer_open" }, { u: 0.68, name: "release" }],
  keys: (() => {
    const out = [];
    const at = (u, k, pull, armP, ease) => {
      const b = lowCrouchBody(k, pull);
      const lArm = k > 0.1
        ? armAt(b, "L", [0.18, b.pelvisPos[1] - 0.14 * k, 0.06], [0.7, -0.6, -0.2])
        : { shL: STAND.shL, elL: STAND.elL };
      const rArm = armP ? armAt(b, "R", armP, [-0.5, -0.8, -0.4]) : { shR: STAND.shR, elR: STAND.elR };
      out.push({ u, ...(ease ? { ease } : {}), pose: { ...b, ...STAND_ARMS, ...lArm, ...rArm, wristR: armP ? [0, 0, 0.35] : [0, 0, 0] } });
    };
    at(0, 0, 0, null);
    at(0.14, 0.45, 0, [-0.08, lerp(0.75, LOW_DRAWER_Y + 0.08, 0.45), 0.20], "inOut");
    at(0.24, 0.80, 0, [-0.04, lerp(0.75, LOW_DRAWER_Y, 0.85), 0.30], "inOut");
    at(0.34, 1, 0, [0, LOW_DRAWER_Y, LOW_Z0], "inOut");
    at(0.51, 1, 0.5, [0, LOW_DRAWER_Y, lerp(LOW_Z0, LOW_Z1, 0.5)], "inOut");
    at(0.68, 1, 1, [0, LOW_DRAWER_Y, LOW_Z1], "inOut");
    at(0.79, 0.72, 0.6, [-0.08, 0.50, 0.14], "inOut");
    at(0.89, 0.35, 0.2, [-0.12, 0.68, 0.10], "inOut");
    at(1, 0, 0, null, "inOut");
    return out;
  })(),
};

// --- open_drawer_mid: waist/desk drawer (y = 0.66 m, matches desk drawer_1 at 0.615 m and cabinet mid-drawer at 0.805 m)
const MID_DRAWER_Y = 0.66 * M;
const MID_Z0 = 0.40 * M;
const MID_Z1 = 0.12 * M;
const midBody = (lean, pull = 0) => body(
  [0, lerp(0.862, 0.77, lean), lerp(0, -0.07, lean) - pull * 0.04],
  [lerp(0.03, 0.26, lean), 0, 0],
  [lerp(0.04, 0.22, lean), -0.06 * lean, 0],
  [lerp(0.03, 0.16, lean), -0.06 * lean, 0],
  [lerp(-0.05, 0.14, lean), 0, 0],
  FEET,
  0.16,
);
const openDrawerMid = {
  name: "open_drawer_mid",
  label: "Mở ngăn kéo tầm hông",
  kind: "oneshot",
  stand: true,
  dur: 1.5,
  base: STAND_BODY,
  contacts: BOTH,
  expr: "focused",
  grab: { u: 0.28, hand: "R" },
  release: { u: 0.66, hand: "R" },
  hands: [[0, "open"], [0.24, "grab"], [0.68, "open"]],
  events: [{ u: 0.28, name: "grab" }, { u: 0.32, name: "drawer_open" }, { u: 0.66, name: "release" }],
  keys: (() => {
    const out = [];
    const at = (u, lean, pull, zHand, ease) => {
      const b = midBody(lean, pull);
      const rArm = zHand != null
        ? armAt(b, "R", [0, MID_DRAWER_Y, zHand], [-0.55, -0.8, -0.35])
        : { shR: STAND.shR, elR: STAND.elR };
      out.push({ u, ...(ease ? { ease } : {}), pose: { ...b, ...STAND_ARMS, ...rArm, wristR: zHand != null ? [0, 0, 0.4] : [0, 0, 0] } });
    };
    at(0, 0, 0, null);
    at(0.14, 0.55, 0, lerp(0.16, MID_Z0, 0.5), "inOut");
    at(0.28, 1, 0, MID_Z0, "inOut");
    at(0.47, 0.85, 0.5, lerp(MID_Z0, MID_Z1, 0.5), "inOut");
    at(0.66, 0.7, 1, MID_Z1, "inOut");
    at(0.84, 0.3, 0.3, lerp(MID_Z1, 0.08, 0.6), "inOut");
    at(1, 0, 0, null, "inOut");
    return out;
  })(),
};

// --- open_drawer_high: top filing cabinet drawer (y = 1.115 m, exact handle height of filing_cabinet drawer_1)
const HIGH_DRAWER_Y = 1.115 * M;
const HIGH_Z0 = 0.44 * M;
const HIGH_Z1 = 0.14 * M;
const highBody = (reach, pull = 0) => body(
  [0, 0.862, -0.02 - pull * 0.03],
  [0.03 - pull * 0.04, 0, 0],
  [0.04 + reach * 0.05 - pull * 0.05, -0.06 * reach, 0],
  [0.03 + reach * 0.04 - pull * 0.04, -0.06 * reach, 0],
  [-0.04 + reach * 0.06, 0, 0],
);
const openDrawerHigh = {
  name: "open_drawer_high",
  label: "Mở ngăn kéo cao",
  kind: "oneshot",
  stand: true,
  dur: 1.45,
  base: STAND_BODY,
  contacts: BOTH,
  expr: "focused",
  grab: { u: 0.26, hand: "R" },
  release: { u: 0.64, hand: "R" },
  hands: [[0, "open"], [0.22, "grab"], [0.66, "open"]],
  events: [{ u: 0.26, name: "grab" }, { u: 0.30, name: "drawer_open" }, { u: 0.64, name: "release" }],
  keys: (() => {
    const out = [];
    const at = (u, reach, pull, zHand, ease) => {
      const b = highBody(reach, pull);
      const rArm = zHand != null
        ? armAt(b, "R", [0, HIGH_DRAWER_Y, zHand], [-0.55, -0.8, -0.35])
        : { shR: STAND.shR, elR: STAND.elR };
      out.push({ u, ...(ease ? { ease } : {}), pose: { ...b, ...STAND_ARMS, ...rArm, wristR: zHand != null ? [0, 0, 0.4] : [0, 0, 0] } });
    };
    at(0, 0, 0, null);
    at(0.13, 0.5, 0, lerp(0.16, HIGH_Z0, 0.5), "inOut");
    at(0.26, 1, 0, HIGH_Z0, "inOut");
    at(0.45, 0.75, 0.5, lerp(HIGH_Z0, HIGH_Z1, 0.5), "inOut");
    at(0.64, 0.55, 1, HIGH_Z1, "inOut");
    at(0.82, 0.25, 0.3, HIGH_Z1 + 0.045, "inOut");
    at(1, 0, 0, null, "inOut");
    return out;
  })(),
};

// --- shut_drawer: palm push to close an open drawer (mid/high range y = 0.88 m)
const SHUT_DRAWER_Y = 0.88 * M;
const SHUT_Z0 = 0.22 * M;
const SHUT_Z1 = 0.47 * M;
const shutDrawer = {
  name: "shut_drawer",
  label: "Đẩy đóng ngăn kéo",
  kind: "oneshot",
  stand: true,
  dur: 1.15,
  base: STAND_BODY,
  contacts: BOTH,
  expr: "focused",
  grab: { u: 0.24, hand: "R" },
  release: { u: 0.62, hand: "R" },
  hands: [[0, "open"], [0.22, "flat"], [0.68, "open"]],
  events: [{ u: 0.24, name: "grab" }, { u: 0.60, name: "drawer_shut" }, { u: 0.62, name: "release" }],
  keys: (() => {
    const out = [];
    const at = (u, lean, zHand, flat, ease) => {
      const b = body(
        [0, 0.862, lean * 0.03],
        [0.03 + lean * 0.06, 0, 0],
        [0.04 + lean * 0.08, -0.05 * lean, 0],
        [0.03 + lean * 0.06, -0.05 * lean, 0],
        [-0.04 + lean * 0.08, 0, 0],
      );
      const rArm = zHand != null
        ? armAt(b, "R", [0, SHUT_DRAWER_Y, zHand], [-0.55, -0.8, -0.35])
        : { shR: STAND.shR, elR: STAND.elR };
      out.push({ u, ...(ease ? { ease } : {}), pose: { ...b, ...STAND_ARMS, ...rArm, wristR: flat ? [-0.9, 0, 0] : [0, 0, 0] } });
    };
    at(0, 0, null, false);
    at(0.24, 0.3, SHUT_Z0, true, "inOut");
    at(0.45, 0.65, lerp(SHUT_Z0, SHUT_Z1, 0.55), true, "in");
    at(0.62, 0.9, SHUT_Z1, true, "out");
    at(0.80, 0.4, lerp(SHUT_Z1, 0.14, 0.6), false, "inOut");
    at(1, 0, null, false, "inOut");
    return out;
  })(),
};

// --- shut_drawer_hip: hands stay free while the right hip bumps an open drawer shut
const shutDrawerHip = {
  name: "shut_drawer_hip",
  label: "Hất hông đóng ngăn kéo",
  kind: "oneshot",
  stand: true,
  dur: 1.0,
  base: STAND_BODY,
  contacts: BOTH,
  expr: "calm",
  grab: { u: 0.30, hand: "R" },
  release: { u: 0.54, hand: "R" },
  hands: "open",
  events: [{ u: 0.44, name: "drawer_shut" }],
  keys: (() => {
    const hipKey = (turn, bump) => ({
      ...body(
        [-bump * 0.11, 0.86 - Math.abs(bump) * 0.015, bump * 0.05],
        [0.03, turn, -bump * 0.08],
        [0.04, -turn * 0.35, bump * 0.06],
        [0.03, -turn * 0.45, bump * 0.04],
        [-0.05, -turn * 0.25, 0],
      ),
      ...STAND_ARMS,
      ...arms([[0.20, -0.22, 0.12], [0.7, -0.4, -0.3]], [[-0.22, -0.18, 0.12], [-0.7, -0.4, -0.3]]),
    });
    return [
      { u: 0, pose: { ...STAND_BODY, ...STAND_ARMS } },
      { u: 0.22, ease: "inOut", pose: hipKey(0.42, -0.35) },
      { u: 0.44, ease: "in", pose: hipKey(0.55, 1.0) },
      { u: 0.62, ease: "out", pose: hipKey(0.32, 0.15) },
      { u: 1, ease: "inOut", pose: { ...STAND_BODY, ...STAND_ARMS } },
    ];
  })(),
};

// --- rummage_drawer (loop): leaning slightly over an open drawer (~0.85 m), sifting contents with both hands
const RUMMAGE_Y = 0.84 * M;
const rummageDrawerKey = (dxR, dzR, dyR, yawH) => {
  const b = body([0, 0.85, -0.02], [0.10, 0, 0], [0.12, 0, 0], [0.10, yawH * 0.25, 0], [0.28, yawH, 0]);
  return {
    ...b,
    ...armAt(b, "L", [0.14, RUMMAGE_Y + 0.02, 0.34], [0.6, -0.8, -0.3]),
    ...armAt(b, "R", [-0.04 + dxR, RUMMAGE_Y + dyR, 0.38 + dzR], [-0.6, -0.8, -0.3]),
    wristL: [0.2, 0, -0.3],
    wristR: [0.15, dxR * 2, 0.2],
  };
};
const rummageDrawer = {
  name: "rummage_drawer",
  label: "Lục tìm trong ngăn kéo",
  kind: "pose",
  stand: true,
  dur: 2.2,
  base: rummageDrawerKey(0, 0, 0, 0),
  contacts: BOTH,
  expr: "focused",
  hands: { L: "grip", R: "open" },
  events: [{ u: 0.25, name: "rustle" }, { u: 0.72, name: "rustle" }],
  keys: [
    { u: 0, pose: rummageDrawerKey(0.0, 0.0, 0.0, 0.0) },
    { u: 0.25, ease: "inOut", pose: rummageDrawerKey(-0.07, 0.05, 0.025, -0.14) },
    { u: 0.50, ease: "inOut", pose: rummageDrawerKey(0.02, -0.02, 0.0, 0.04) },
    { u: 0.75, ease: "inOut", pose: rummageDrawerKey(0.07, 0.04, 0.03, 0.16) },
  ],
};

// --- open_cabinet: two doors (wardrobe in furniture.mjs: door_l/door_r handles at x = ±0.045, y = 1.02 m, pivots ±0.495 m)
const CAB_Y = 1.02 * M;
const CAB_Z = 0.46 * M;
const CAB_PIV = 0.495 * M;
const CAB_R = 0.45 * M;
const CAB_ROOT = [
  { u: 0.28, x: 0, z: 0 },
  { u: 0.52, x: 0, z: -0.14, ease: "inOut" },
  { u: 0.74, x: 0, z: -0.24, ease: "inOut" },
];
const cabDoorHandle = (side, ang) => {
  const sg = side === "L" ? 1 : -1; // door_l is on actor's +x (left), door_r on actor's -x (right)
  return [sg * (CAB_PIV - CAB_R * Math.cos(ang)), CAB_Y, CAB_Z - CAB_R * Math.sin(ang)];
};
const cabPose = (u, lean) => {
  const root = rootAt(CAB_ROOT, u);
  const fl = u < 0.30 ? FL : u < 0.50 ? lerp3(FL, [0.155, AH, -0.25], smooth((u - 0.30) / 0.20)) : [0.155, AH, -0.25];
  const fr = u < 0.52 ? FR : u < 0.72 ? lerp3(FR, [-0.156, AH, -0.40], smooth((u - 0.52) / 0.20)) : [-0.156, AH, -0.40];
  const lift = (u0, u1) => (u > u0 && u < u1 ? 0.08 * Math.sqrt(Math.sin((Math.PI * (u - u0)) / (u1 - u0))) : 0);
  const feet = { L: [fl[0] - root[0], fl[1] + lift(0.30, 0.50), fl[2] - root[1]], R: [fr[0] - root[0], fr[1] + lift(0.52, 0.72), fr[2] - root[1]] };
  return { root, b: body([0, 0.86, lean * 0.02], [0.03 + lean * 0.04, 0, 0], [0.04 + lean * 0.08, 0, 0], [0.03 + lean * 0.06, 0, 0], [-0.04 + lean * 0.05, 0, 0], feet) };
};
const openCabinet = {
  name: "open_cabinet",
  label: "Mở hai cánh tủ",
  kind: "oneshot",
  stand: true,
  dur: 2.3,
  base: STAND_BODY,
  root: CAB_ROOT,
  contacts: { L: [[0, 0.30], [0.50, 1]], R: [[0, 0.52], [0.72, 1]] },
  expr: "focused",
  grab: { u: 0.24, hand: "both" },
  release: { u: 0.70, hand: "both" },
  hands: [[0, "open"], [0.20, "grab"], [0.72, "open"]],
  events: [{ u: 0.24, name: "grab" }, { u: 0.30, name: "door_open" }, { u: 0.70, name: "release" }],
  keys: (() => {
    const out = [];
    const at = (u, lean, mode, ang = 0, ease) => {
      const { root, b } = cabPose(u, lean);
      let lr;
      if (mode === "handle") {
        lr = {
          ...armAt(b, "L", cabDoorHandle("L", ang), [0.8, -0.7, -0.3], root),
          ...armAt(b, "R", cabDoorHandle("R", ang), [-0.8, -0.7, -0.3], root),
          wristL: [0, 0, -0.35],
          wristR: [0, 0, 0.35],
        };
      } else if (mode === "reach") {
        lr = {
          ...armAt(b, "L", lerp3([0.15, 0.75, 0.12], cabDoorHandle("L", 0), 0.55), [0.8, -0.7, -0.3], root),
          ...armAt(b, "R", lerp3([-0.15, 0.75, 0.12], cabDoorHandle("R", 0), 0.55), [-0.8, -0.7, -0.3], root),
        };
      } else {
        lr = STAND_ARMS;
      }
      out.push({ u, ...(ease ? { ease } : {}), pose: { ...b, ...STAND_ARMS, ...lr } });
    };
    at(0, 0, "rest");
    at(0.12, 0.5, "reach", 0, "inOut");
    at(0.24, 0.8, "handle", 0, "inOut");
    at(0.40, 0.3, "handle", 0.55, "inOut");
    at(0.55, -0.1, "handle", 1.05, "inOut");
    at(0.70, -0.15, "handle", 1.38, "inOut");
    at(0.84, 0, "rest", 0, "inOut");
    at(1, 0, "rest");
    return out;
  })(),
};

// --- open_fridge: appliances.mjs fridge handle (`use`) at x_model = -0.285 (actor's LEFT +x), y = 1.15 m,
// right-hinged at x_model = +0.365 (actor's RIGHT -x). Left hand grabs & swings door wide while stepping back-left.
const FRIDGE_Y = 1.15 * M;
const FRIDGE_Z = 0.49 * M;
const FRIDGE_HINGE = [-0.365 * M, FRIDGE_Z];
const FRIDGE_R = 0.65 * M;
const FRIDGE_ROOT = [
  { u: 0.28, x: 0, z: 0 },
  { u: 0.50, x: 0.02, z: -0.14, ease: "inOut" },
  { u: 0.72, x: 0.04, z: -0.26, ease: "inOut" },
];
const fridgeHandleAt = (ang) => [
  FRIDGE_HINGE[0] + FRIDGE_R * Math.cos(ang),
  FRIDGE_Y,
  FRIDGE_HINGE[1] - FRIDGE_R * Math.sin(ang),
];
const fridgePose = (u, lean, twist) => {
  const root = rootAt(FRIDGE_ROOT, u);
  const fl = u < 0.28 ? FL : u < 0.48 ? lerp3(FL, [0.18, AH, -0.22], smooth((u - 0.28) / 0.20)) : [0.18, AH, -0.22];
  const fr = u < 0.50 ? FR : u < 0.70 ? lerp3(FR, [-0.14, AH, -0.42], smooth((u - 0.50) / 0.20)) : [-0.14, AH, -0.42];
  const lift = (u0, u1) => (u > u0 && u < u1 ? 0.08 * Math.sqrt(Math.sin((Math.PI * (u - u0)) / (u1 - u0))) : 0);
  const feet = { L: [fl[0] - root[0], fl[1] + lift(0.28, 0.48), fl[2] - root[1]], R: [fr[0] - root[0], fr[1] + lift(0.50, 0.70), fr[2] - root[1]] };
  return { root, b: body([0, 0.86, 0], [0.03, twist * 0.2, 0], [0.04 + lean * 0.06, twist * 0.4, 0], [0.03 + lean * 0.06, twist * 0.4, 0], [-0.04, -twist * 0.3, 0], feet) };
};
const openFridge = {
  name: "open_fridge",
  label: "Mở cửa tủ lạnh",
  kind: "oneshot",
  stand: true,
  dur: 2.2,
  base: STAND_BODY,
  root: FRIDGE_ROOT,
  contacts: { L: [[0, 0.28], [0.48, 1]], R: [[0, 0.50], [0.70, 1]] },
  expr: "focused",
  grab: { u: 0.24, hand: "L" },
  release: { u: 0.68, hand: "L" },
  hands: [[0, { L: "open", R: "open" }], [0.20, { L: "grab", R: "open" }], [0.70, { L: "open", R: "open" }]],
  events: [{ u: 0.24, name: "grab" }, { u: 0.28, name: "door_open" }, { u: 0.68, name: "release" }],
  keys: (() => {
    const out = [];
    const at = (u, lean, twist, mode, ang = 0, ease) => {
      const { root, b } = fridgePose(u, lean, twist);
      let lArm;
      if (mode === "handle") lArm = armAt(b, "L", fridgeHandleAt(ang), [0.7, -0.7, -0.3], root);
      else if (mode === "reach") lArm = armAt(b, "L", lerp3([0.22, 0.78, 0.12], fridgeHandleAt(0), 0.55), [0.7, -0.7, -0.3], root);
      else lArm = { shL: STAND.shL, elL: STAND.elL };
      out.push({ u, ...(ease ? { ease } : {}), pose: { ...b, ...STAND_ARMS, ...lArm, wristL: mode === "handle" ? [0, 0, -0.5] : [0, 0, 0] } });
    };
    at(0, 0, 0, "rest");
    at(0.12, 0.5, 0.1, "reach", 0, "inOut");
    at(0.24, 0.8, 0.18, "handle", 0, "inOut");
    at(0.42, 0.3, -0.05, "handle", 0.65, "inOut");
    at(0.56, 0, -0.18, "handle", 1.15, "inOut");
    at(0.68, 0, -0.24, "handle", 1.48, "inOut");
    at(0.84, 0, -0.1, "rest", 0, "inOut");
    at(1, 0, 0, "rest");
    return out;
  })(),
};

// --- open_locker: locker_safe.mjs metal_locker handle (`use`) at x_model = +0.160 (actor's RIGHT -x), y = 0.940 m,
// left-hinged at x_model = -0.222 (actor's LEFT +x). Right hand grabs & pulls door open while stepping back slightly.
const LOCKER_Y = 0.94 * M;
const LOCKER_Z = 0.48 * M;
const LOCKER_HINGE = [0.222 * M, LOCKER_Z];
const LOCKER_R = 0.382 * M;
const LOCKER_ROOT = [
  { u: 0.26, x: 0, z: 0 },
  { u: 0.52, x: -0.08, z: -0.16, ease: "inOut" },
];
const lockerHandleAt = (ang) => [
  LOCKER_HINGE[0] - LOCKER_R * Math.cos(ang),
  LOCKER_Y,
  LOCKER_HINGE[1] - LOCKER_R * Math.sin(ang),
];
const lockerPose = (u, lean, twist) => {
  const root = rootAt(LOCKER_ROOT, u);
  const fr = u < 0.28 ? FR : u < 0.50 ? lerp3(FR, [-0.26, AH, -0.34], smooth((u - 0.28) / 0.22)) : [-0.26, AH, -0.34];
  const fl = u < 0.38 ? FL : u < 0.54 ? lerp3(FL, [0.08, AH, -0.16], smooth((u - 0.38) / 0.16)) : [0.08, AH, -0.16];
  const lift = (u0, u1) => (u > u0 && u < u1 ? 0.07 * Math.sqrt(Math.sin((Math.PI * (u - u0)) / (u1 - u0))) : 0);
  const feet = { L: [fl[0] - root[0], fl[1] + lift(0.38, 0.54), fl[2] - root[1]], R: [fr[0] - root[0], fr[1] + lift(0.28, 0.50), fr[2] - root[1]] };
  return { root, b: body([0, 0.86, 0], [0.03, twist * 0.2, 0], [0.04 + lean * 0.06, twist * 0.4, 0], [0.03 + lean * 0.06, twist * 0.4, 0], [-0.04, -twist * 0.3, 0], feet) };
};
const openLocker = {
  name: "open_locker",
  label: "Mở tủ sắt",
  kind: "oneshot",
  stand: true,
  dur: 2.0,
  base: STAND_BODY,
  root: LOCKER_ROOT,
  contacts: { L: [[0, 0.38], [0.54, 1]], R: [[0, 0.28], [0.50, 1]] },
  expr: "focused",
  grab: { u: 0.24, hand: "R" },
  release: { u: 0.66, hand: "R" },
  hands: [[0, "open"], [0.20, "grab"], [0.68, "open"]],
  events: [{ u: 0.24, name: "grab" }, { u: 0.28, name: "door_open" }, { u: 0.66, name: "release" }],
  keys: (() => {
    const out = [];
    const at = (u, lean, twist, mode, ang = 0, ease) => {
      const { root, b } = lockerPose(u, lean, twist);
      let rArm;
      if (mode === "handle") rArm = armAt(b, "R", lockerHandleAt(ang), [-0.7, -0.7, -0.3], root);
      else if (mode === "reach") rArm = armAt(b, "R", lerp3([-0.20, 0.78, 0.12], lockerHandleAt(0), 0.55), [-0.7, -0.7, -0.3], root);
      else rArm = { shR: STAND.shR, elR: STAND.elR };
      out.push({ u, ...(ease ? { ease } : {}), pose: { ...b, ...STAND_ARMS, ...rArm, wristR: mode === "handle" ? [0, 0, 0.45] : [0, 0, 0] } });
    };
    at(0, 0, 0, "rest");
    at(0.12, 0.5, -0.1, "reach", 0, "inOut");
    at(0.24, 0.8, -0.15, "handle", 0, "inOut");
    at(0.45, 0.25, 0.1, "handle", 0.82, "inOut");
    at(0.66, 0, 0.22, "handle", 1.48, "inOut");
    at(0.84, 0, 0.08, "rest", 0, "inOut");
    at(1, 0, 0, "rest");
    return out;
  })(),
};

// --- search_shelf: upper-body layer (`mask: "upper"`) over a slow walk or stand — scan shelves, reach to shop_shelf
// tier (y = 1.28 m -> chest +0.18), grab an item, and pull it in.
const SHELF_SCAN_BASE = {
  ...STAND,
  lowSpineRot: [0.04, 0, 0],
  upChestRot: [0.02, 0.05, 0],
  headRot: [-0.08, 0.28, 0],
  shL: STAND.shL,
  elL: STAND.elL,
  shR: STAND.shR,
  elR: STAND.elR,
  wristL: [0, 0, 0],
  wristR: [0, 0, 0],
};
const searchShelf = {
  name: "search_shelf",
  label: "Quét kệ và với lấy đồ (lớp thân trên)",
  kind: "oneshot",
  dur: 2.8,
  mask: "upper",
  base: SHELF_SCAN_BASE,
  expr: "focused",
  prop: [[0, null], [0.54, "can:R"]],
  grab: { u: 0.54, hand: "R" },
  hands: [[0, { R: "open" }], [0.50, { R: "grab" }]],
  events: [{ u: 0.54, name: "grab" }],
  keys: [
    { u: 0, pose: { upChestRot: [0.02, 0.0, 0], headRot: [-0.08, 0.22, 0], shR: STAND.shR, elR: STAND.elR, wristR: [0, 0, 0] } },
    // scan across shelf
    { u: 0.20, ease: "inOut", pose: { upChestRot: [0.02, -0.08, 0], headRot: [-0.14, -0.26, 0], ...armTo("R", [-0.22, -0.05, 0.16], [-0.6, -0.8, -0.2]) } },
    // spot item, reach out to y ≈ 1.28 m (chest +0.18, forward 0.46)
    { u: 0.42, ease: "inOut", pose: { upChestRot: [0.04, -0.06, 0], headRot: [-0.12, -0.16, 0], ...armTo("R", [-0.16, 0.18, 0.44], [-0.55, -0.8, -0.2]), wristR: [0, 0, 0.2] } },
    { u: 0.54, ease: "inOut", pose: { upChestRot: [0.05, -0.06, 0], headRot: [-0.10, -0.14, 0], ...armTo("R", [-0.15, 0.19, 0.47], [-0.55, -0.8, -0.2]), wristR: [0, 0, 0.3] } },
    // bring taken item in toward chest/waist
    { u: 0.80, ease: "inOut", pose: { upChestRot: [0.03, 0.0, 0], headRot: [0.16, 0, 0], ...armTo("R", [-0.14, -0.08, 0.24], [-0.6, -0.8, -0.3]), wristR: [0, 0, 0.25] } },
    { u: 1, ease: "inOut", pose: { upChestRot: [0.02, 0.0, 0], headRot: [-0.04, 0, 0], ...armTo("R", [-0.20, -0.18, 0.14], [-0.6, -0.8, -0.3]), wristR: [0, 0, 0.2] } },
  ],
};

// --- check_under: kneel down very low, brace left hand near floor, peer under a bed (0.14 m gap) or desk (0.71 m)
// while sweeping right hand underneath, then push back up to STAND_BODY.
const checkUnderBody = (k, lookYaw, stepK = k, liftR = 0) => {
  const py = lerp(0.862, 0.37, k);
  const pz = lerp(0, -0.10, k);
  const rFoot = lerp3(FR, [-0.16, AH, -0.34], stepK);
  rFoot[1] += liftR;
  return body(
    [0, py, pz],
    [lerp(0.03, 0.58, k), 0, 0],
    [lerp(0.04, 0.38, k), lerp(0, lookYaw * 0.2, k), 0],
    [lerp(0.03, 0.28, k), lerp(0, lookYaw * 0.3, k), 0],
    [lerp(-0.05, -0.94, k), lookYaw, 0],
    { L: FL, R: rFoot },
    0.15,
  );
};
const checkUnder = {
  name: "check_under",
  label: "Quỳ nhìn và mò dưới gầm giường / bàn",
  kind: "oneshot",
  stand: true,
  dur: 3.2,
  base: STAND_BODY,
  contacts: { L: [[0, 1]], R: [[0, 0.06], [0.24, 0.68], [0.95, 1]] },
  expr: "focused",
  hands: [[0, "open"], [0.22, { L: "flat", R: "open" }], [0.80, "open"]],
  events: [{ u: 0.25, name: "kneel" }, { u: 0.50, name: "sweep" }, { u: 0.85, name: "stand" }],
  keys: (() => {
    const out = [];
    const at = (u, k, lookYaw, rTarget, stepK = k, liftR = 0, ease) => {
      const b = checkUnderBody(k, lookYaw, stepK, liftR);
      const lArm = k > 0.2
        ? armAt(b, "L", [0.22, lerp(0.60, 0.08 * M, k), 0.24 * M], [0.7, -0.3, -0.5])
        : { shL: STAND.shL, elL: STAND.elL };
      const rArm = rTarget
        ? armAt(b, "R", rTarget, [-0.7, -0.4, -0.4])
        : { shR: STAND.shR, elR: STAND.elR };
      out.push({ u, ...(ease ? { ease } : {}), pose: { ...b, ...STAND_ARMS, ...lArm, ...rArm, wristL: k > 0.5 ? [-0.9, 0, 0] : [0, 0, 0] } });
    };
    at(0, 0, 0, null, 0, 0);
    at(0.06, 0, 0, null, 0, 0);
    at(0.14, 0.45, 0.05, [-0.16, 0.42 * M, 0.26 * M], 0.55, 0.06, "inOut");
    at(0.24, 1, 0.12, [-0.14, 0.14 * M, 0.36 * M], 1, 0, "inOut");
    at(0.45, 1, -0.22, [-0.04, 0.12 * M, 0.40 * M], 1, 0, "inOut");
    at(0.68, 1, 0.18, [-0.18, 0.13 * M, 0.35 * M], 1, 0, "inOut");
    at(0.84, 0.45, 0.05, [-0.18, 0.52, 0.16], 0.50, 0.06, "inOut");
    at(0.95, 0, 0, null, 0, 0, "inOut");
    at(1, 0, 0, null, 0, 0);
    return out;
  })(),
};

// ===================================================================================================================
// Row 51 — Search things
// ===================================================================================================================

// --- rummage_bag (loop): crouched over a bag on the floor (bag.mjs mouth ~0.25 m), left hand holds mouth, right searches
const RUM_BAG_FEET = { L: [0.16, AH, 0.02], R: [-0.16, AH, -0.06] };
const rumBagKey = (dx, dz, dy, yaw) => {
  const b = body([0, 0.46, -0.10], [0.46, 0, 0], [0.24, 0, 0], [0.16, yaw * 0.25, 0], [-0.46, yaw, 0], RUM_BAG_FEET, 0.3);
  return {
    ...b,
    ...armAt(b, "L", [0.11, 0.25 * M, 0.42 * M], [0.7, -0.5, -0.3]),
    ...armAt(b, "R", [-0.04 + dx, (0.21 + dy) * M, (0.43 + dz) * M], [-0.7, -0.5, -0.3]),
    wristL: [0.2, 0, -0.4],
    wristR: [0.25, dx * 2, 0.2],
  };
};
const rummageBag = {
  name: "rummage_bag",
  label: "Ngồi xổm lục túi dưới sàn",
  kind: "pose",
  dur: 2.2,
  base: rumBagKey(0, 0, 0, 0),
  contacts: BOTH,
  expr: "focused",
  hands: { L: "grip", R: "grab" },
  events: [{ u: 0.28, name: "rustle" }, { u: 0.74, name: "rustle" }],
  keys: [
    { u: 0, pose: rumBagKey(0, 0, 0, 0) },
    { u: 0.26, ease: "inOut", pose: rumBagKey(-0.06, 0.04, 0.04, -0.14) },
    { u: 0.52, ease: "inOut", pose: rumBagKey(0.02, -0.03, 0.01, 0.05) },
    { u: 0.76, ease: "inOut", pose: rumBagKey(0.06, 0.03, 0.05, 0.14) },
  ],
};

// --- stuff_bag: standing, left hand holds a bag mouth open at waist height, right hand puts an item inside (`stow`)
const BAG_MOUTH_P = [0.12, 0.90 * M, 0.34 * M];
const stuffBagBody = (lean) => body(
  [0, 0.86, 0],
  [0.03 + lean * 0.04, 0, 0],
  [0.04 + lean * 0.08, 0.05 * lean, 0],
  [0.03 + lean * 0.08, 0.06 * lean, 0],
  [lean * 0.36, 0.12 * lean, 0],
);
const stuffBag = {
  name: "stuff_bag",
  label: "Nhét đồ vào túi đang mở",
  kind: "oneshot",
  stand: true,
  dur: 1.65,
  base: STAND_BODY,
  contacts: BOTH,
  expr: "focused",
  prop: [[0, "can:R"], [0.58, null]],
  release: { u: 0.58, hand: "R" },
  hands: [[0, { L: "grip", R: "grip" }], [0.60, { L: "grip", R: "open" }], [0.85, { L: "open", R: "open" }]],
  events: [{ u: 0.58, name: "stow" }],
  keys: (() => {
    const out = [];
    const at = (u, lean, lP, rP, ease) => {
      const b = stuffBagBody(lean);
      const lArm = lP ? armAt(b, "L", lP, [0.7, -0.8, -0.2]) : { shL: STAND.shL, elL: STAND.elL };
      const rArm = rP ? armAt(b, "R", rP, [-0.7, -0.8, -0.2]) : { shR: STAND.shR, elR: STAND.elR };
      out.push({ u, ...(ease ? { ease } : {}), pose: { ...b, ...STAND_ARMS, ...lArm, ...rArm, wristL: lP ? [0, 0, -0.3] : [0, 0, 0], wristR: rP ? [0.2, 0, 0.2] : [0, 0, 0] } });
    };
    at(0, 0, null, null);
    at(0.24, 0.8, BAG_MOUTH_P, [-0.06, 1.06 * M, 0.34 * M], "inOut");
    at(0.42, 1.0, BAG_MOUTH_P, [0.09, 1.02 * M, 0.34 * M], "inOut");
    at(0.58, 1.0, BAG_MOUTH_P, [0.10, 0.87 * M, 0.34 * M], "inOut");
    at(0.76, 0.6, BAG_MOUTH_P, [-0.08, 0.96 * M, 0.28 * M], "inOut");
    at(1, 0, null, null, "inOut");
    return out;
  })(),
};

// --- bag_on: swing backpack up from right hand onto back and pull both straps onto shoulders (`mount_back`)
const STRAP_TOP_L = [0.16, 0.16, 0.13];
const STRAP_TOP_R = [-0.16, 0.16, 0.13];
const STRAP_SNUG_L = [0.12, -0.02, 0.14];
const STRAP_SNUG_R = [-0.12, -0.02, 0.14];
const bagOn = {
  name: "bag_on",
  label: "Đeo ba lô lên vai",
  kind: "oneshot",
  stand: true,
  dur: 1.85,
  base: STAND_BODY,
  contacts: BOTH,
  expr: "focused",
  prop: [[0, "bag:R"], [0.64, null]],
  grab: { u: 0.06, hand: "R" },
  release: { u: 0.80, hand: "both" },
  hands: [[0, { L: "open", R: "grip" }], [0.58, "grip"], [0.84, "open"]],
  events: [{ u: 0.64, name: "mount_back" }],
  keys: [
    { u: 0, pose: { ...STAND_BODY, ...STAND_ARMS, ...armTo("R", [-0.22, -0.18, 0.12], [-0.65, -0.8, -0.35]) } },
    // swing pack up beside right shoulder
    { u: 0.24, ease: "inOut", pose: { ...body([0, 0.86, 0], [0.04, -0.08, 0], [0.06, -0.08, 0], [0.08, -0.08, -0.04], [-0.04, 0.1, 0]), ...armTo("L", [0.20, 0.04, 0.20], [0.7, -0.8, -0.2]), ...armTo("R", [-0.30, 0.24, 0.14], [-0.85, -0.5, -0.3]) } },
    // thread arms back into straps behind shoulder plane
    { u: 0.48, ease: "inOut", pose: { ...body([0, 0.855, 0.01], [0.06, 0, 0], [0.10, 0, 0], [0.10, 0, 0], [-0.06, 0, 0]), ...armTo("L", [0.24, 0.14, 0.02], [0.8, -0.3, -0.6]), ...armTo("R", [-0.24, 0.14, 0.02], [-0.8, -0.3, -0.6]) } },
    // catch both straps high on front of shoulders
    { u: 0.64, ease: "inOut", pose: { ...body([0, 0.86, 0], [0.04, 0, 0], [0.06, 0, 0], [0.06, 0, 0], [-0.04, 0, 0]), ...arms([STRAP_TOP_L, [0.7, -0.6, -0.3]], [STRAP_TOP_R, [-0.7, -0.6, -0.3]]) } },
    // tug straps snug down chest
    { u: 0.80, ease: "inOut", pose: { ...body([0, 0.862, 0], [0.02, 0, 0], [0.02, 0, 0], [0.02, 0, 0], [-0.02, 0, 0]), ...arms([STRAP_SNUG_L, [0.7, -0.8, -0.3]], [STRAP_SNUG_R, [-0.7, -0.8, -0.3]]) } },
    { u: 1, ease: "inOut", pose: { ...STAND_BODY, ...STAND_ARMS } },
  ],
};

// --- bag_off: slip backpack off both shoulders into the right hand
const bagOff = {
  name: "bag_off",
  label: "Tháo ba lô khỏi vai",
  kind: "oneshot",
  stand: true,
  dur: 1.75,
  base: STAND_BODY,
  contacts: BOTH,
  expr: "focused",
  prop: [[0, null], [0.62, "bag:R"]],
  grab: { u: 0.22, hand: "R" },
  release: { u: 0.92, hand: "R" },
  hands: [[0, "open"], [0.20, "grip"], [0.58, { L: "open", R: "grip" }]],
  events: [{ u: 0.42, name: "unmount_back" }],
  keys: [
    { u: 0, pose: { ...STAND_BODY, ...STAND_ARMS } },
    // grab both front straps at chest
    { u: 0.22, ease: "inOut", pose: { ...body([0, 0.862, 0], [0.03, 0, 0], [0.05, 0, 0], [0.05, 0, 0], [-0.04, 0, 0]), ...arms([STRAP_SNUG_L, [0.7, -0.8, -0.3]], [STRAP_SNUG_R, [-0.7, -0.8, -0.3]]) } },
    // push straps wide off shoulders
    { u: 0.42, ease: "inOut", pose: { ...body([0, 0.858, 0], [0.05, 0.05, 0], [0.08, 0.05, 0], [0.08, 0.05, 0], [-0.05, -0.05, 0]), ...armTo("L", [0.28, 0.08, 0.06], [0.85, -0.4, -0.4]), ...armTo("R", [-0.28, 0.14, 0.08], [-0.85, -0.4, -0.4]) } },
    // swing pack round right side to front/hip in right hand
    { u: 0.68, ease: "inOut", pose: { ...body([0, 0.86, 0], [0.04, -0.06, 0], [0.06, -0.06, 0], [0.06, -0.06, 0], [0.08, 0.05, 0]), ...armTo("L", [0.18, -0.18, 0.10], [0.6, -0.8, -0.2]), ...armTo("R", [-0.28, 0.10, 0.22], [-0.8, -0.6, -0.3]) } },
    { u: 1, ease: "inOut", pose: { ...STAND_BODY, ...STAND_ARMS, ...armTo("R", [-0.22, -0.20, 0.12], [-0.65, -0.8, -0.35]) } },
  ],
};

// --- read_label: bring a food_can in front of chest/face (clear of head sphere!) and rotate wrist to read label
const CAN_READ_R = [-0.04, 0.14, 0.34];
const CAN_READ_L = [0.04, 0.14, 0.34];
const readLabel = {
  name: "read_label",
  label: "Xoay lon đồ hộp đọc nhãn",
  kind: "oneshot",
  stand: true,
  dur: 2.3,
  base: STAND_BODY,
  contacts: BOTH,
  expr: "focused",
  prop: "can:R",
  hands: [[0, { L: "open", R: "grip" }], [0.22, { L: "cup", R: "grip" }], [0.80, { L: "open", R: "grip" }]],
  events: [{ u: 0.45, name: "turn_can" }],
  keys: [
    { u: 0, pose: { ...STAND_BODY, ...STAND_ARMS, ...armTo("R", [-0.20, -0.14, 0.16], [-0.65, -0.8, -0.3]) } },
    { u: 0.24, ease: "inOut", pose: { ...body([0, 0.862, 0], [0.03, 0, 0], [0.05, 0, 0], [0.06, 0, 0], [0.36, 0, 0]), ...arms([CAN_READ_L, [0.7, -0.7, -0.2]], [CAN_READ_R, [-0.7, -0.7, -0.2]]), wristR: [0, 0, 0.1] } },
    { u: 0.48, ease: "inOut", pose: { ...body([0, 0.862, 0], [0.03, 0, 0], [0.05, 0, 0], [0.06, 0.03, 0], [0.38, -0.05, 0.03]), ...arms([CAN_READ_L, [0.7, -0.7, -0.2]], [CAN_READ_R, [-0.7, -0.7, -0.2]]), wristR: [0, 0.95, 0.1] } },
    { u: 0.72, ease: "inOut", pose: { ...body([0, 0.862, 0], [0.03, 0, 0], [0.05, 0, 0], [0.06, -0.02, 0], [0.38, 0.05, -0.03]), ...arms([CAN_READ_L, [0.7, -0.7, -0.2]], [CAN_READ_R, [-0.7, -0.7, -0.2]]), wristR: [0, -0.75, 0.1] } },
    { u: 1, ease: "inOut", pose: { ...STAND_BODY, ...STAND_ARMS, ...armTo("R", [-0.20, -0.14, 0.16], [-0.65, -0.8, -0.3]) } },
  ],
};

// --- search_body: kneel beside a corpse (body lying in front/right), pat down torso/pockets, roll shoulder slightly, take item
const searchBodyPose = (k, yaw, stepK = k, liftR = 0) => {
  const rFoot = lerp3(FR, [-0.16, AH, -0.36], stepK);
  rFoot[1] += liftR;
  return body(
    [0, lerp(0.862, 0.41, k), lerp(0, -0.05, k)],
    [lerp(0.03, 0.42, k), 0, 0],
    [lerp(0.04, 0.28, k), yaw * 0.3, 0],
    [lerp(0.03, 0.24, k), yaw * 0.4, 0],
    [lerp(-0.05, -0.32, k), yaw * 0.4, 0],
    { L: FL, R: rFoot },
    0.15,
  );
};
const searchBody = {
  name: "search_body",
  label: "Quỳ lục soát thi thể",
  kind: "oneshot",
  stand: true,
  dur: 3.4,
  base: STAND_BODY,
  contacts: { L: [[0, 1]], R: [[0, 0.06], [0.22, 0.74], [0.95, 1]] },
  expr: "grim",
  prop: [[0, null], [0.74, "can:R"]],
  grab: { u: 0.74, hand: "R" },
  hands: [[0, "open"], [0.24, { L: "flat", R: "flat" }], [0.50, { L: "grip", R: "flat" }], [0.72, { L: "grip", R: "grab" }], [0.88, { L: "open", R: "grip" }]],
  events: [{ u: 0.24, name: "kneel" }, { u: 0.36, name: "pat" }, { u: 0.54, name: "pat" }, { u: 0.74, name: "grab" }],
  keys: (() => {
    const out = [];
    const at = (u, k, yaw, lP, rP, stepK = k, liftR = 0, ease) => {
      const b = searchBodyPose(k, yaw, stepK, liftR);
      const lArm = lP ? armAt(b, "L", lP, [0.7, -0.5, -0.3]) : { shL: STAND.shL, elL: STAND.elL };
      const rArm = rP ? armAt(b, "R", rP, [-0.7, -0.5, -0.3]) : { shR: STAND.shR, elR: STAND.elR };
      out.push({ u, ...(ease ? { ease } : {}), pose: { ...b, ...STAND_ARMS, ...lArm, ...rArm, wristL: lP ? [-0.4, 0, 0] : [0, 0, 0], wristR: rP ? [-0.4, 0, 0] : [0, 0, 0] } });
    };
    at(0, 0, 0, null, null, 0, 0);
    at(0.06, 0, 0, null, null, 0, 0);
    at(0.14, 0.45, 0, [0.18, 0.48, 0.22], [-0.14, 0.46, 0.24], 0.55, 0.06, "inOut");
    // kneel down beside the body
    at(0.22, 1, 0, [0.16, 0.24 * M, 0.32 * M], [-0.08, 0.22 * M, 0.34 * M], 1, 0, "inOut");
    // pat down chest & hip pockets
    at(0.36, 1, -0.06, [0.16, 0.22 * M, 0.34 * M], [-0.14, 0.16 * M, 0.36 * M], 1, 0, "inOut");
    // left hand rolls shoulder slightly toward actor while right hand reaches behind pocket
    at(0.54, 1, 0.10, [0.14, 0.28 * M, 0.32 * M], [-0.04, 0.14 * M, 0.38 * M], 1, 0, "inOut");
    // grab item from body
    at(0.74, 1, 0.04, [0.14, 0.26 * M, 0.31 * M], [-0.08, 0.18 * M, 0.35 * M], 1, 0, "inOut");
    // stand back up holding item
    at(0.86, 0.4, 0, [0.14, 0.64, 0.12], [-0.18, 0.62, 0.18], 0.50, 0.06, "inOut");
    at(0.95, 0, 0, null, [-0.20, 0.72, 0.14], 0, 0, "inOut");
    at(1, 0, 0, null, [-0.20, 0.72, 0.14], 0, 0);
    return out;
  })(),
};

// --- count_supplies: items in a row on a table (table top y = 0.75 m, items ~0.10 m tall -> tap at y = 0.86 m),
// right index taps 4 items across from left (+x) to right (-x) while head tracks.
const TABLE_TAP_Y = 0.86 * M;
const TABLE_TAP_Z = 0.42 * M;
const countBody = (yaw) => body(
  [0, 0.86, 0],
  [0.04, 0, 0],
  [0.06, yaw * 0.2, 0],
  [0.06, yaw * 0.3, 0],
  [0.36, yaw * 0.7, 0],
);
const countSupplies = {
  name: "count_supplies",
  label: "Đếm đồ tiếp tế trên bàn",
  kind: "oneshot",
  stand: true,
  dur: 2.6,
  base: STAND_BODY,
  contacts: BOTH,
  expr: "focused",
  hands: [[0, { L: "open", R: "open" }], [0.14, { L: "open", R: "point" }], [0.86, { L: "open", R: "open" }]],
  events: [{ u: 0.20, name: "tap" }, { u: 0.38, name: "tap" }, { u: 0.56, name: "tap" }, { u: 0.74, name: "tap" }],
  keys: (() => {
    const out = [];
    const at = (u, yaw, rP, ease) => {
      const b = countBody(yaw);
      const rArm = rP ? armAt(b, "R", rP, [-0.6, -0.8, -0.3]) : { shR: STAND.shR, elR: STAND.elR };
      out.push({ u, ...(ease ? { ease } : {}), pose: { ...b, ...STAND_ARMS, ...rArm, wristR: rP ? [0.15, 0, 0] : [0, 0, 0] } });
    };
    const xs = [0.21, 0.07, -0.07, -0.21];
    const us = [0.20, 0.38, 0.56, 0.74];
    at(0, 0, null);
    for (let i = 0; i < 4; i++) {
      const x = xs[i];
      const yaw = x * 0.9;
      if (i > 0) at(us[i] - 0.09, lerp(xs[i - 1], x, 0.5) * 0.9, [lerp(xs[i - 1], x, 0.5), TABLE_TAP_Y + 0.05, TABLE_TAP_Z], "inOut");
      else at(0.11, yaw, [x, TABLE_TAP_Y + 0.05, TABLE_TAP_Z], "inOut");
      at(us[i], yaw, [x, TABLE_TAP_Y, TABLE_TAP_Z], "in");
    }
    at(0.88, -0.08, [-0.20, TABLE_TAP_Y + 0.06, 0.24], "out");
    at(1, 0, null, "inOut");
    return out;
  })(),
};

export const searchPose = { body, armAt, armTo, stand: { ...STAND_BODY, ...STAND_ARMS }, contacts: BOTH, scale: DD.scale };

export const SURVIVAL_SEARCH_CLIPS = [
  // Row 50: search furniture
  openDrawerLow,
  openDrawerMid,
  openDrawerHigh,
  shutDrawer,
  shutDrawerHip,
  rummageDrawer,
  openCabinet,
  openFridge,
  openLocker,
  searchShelf,
  checkUnder,
  // Row 51: search things
  rummageBag,
  stuffBag,
  bagOn,
  bagOff,
  readLabel,
  searchBody,
  countSupplies,
];
