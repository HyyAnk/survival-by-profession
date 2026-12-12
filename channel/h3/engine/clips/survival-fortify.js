// Wave 7 fortify & chains/ties clips (moves roadmap rows 52-53, 2026-12-11).
// Hand-keyed for rig D (head 45 cm across on a short body; total arm reach 0.54 from shoulder).
// Conventions as acting2.js: armTo (chest space) + armAt (rig D actor frame) + legsTo (anchored ankles).
// Tool swings (hammer_nail, hammer_nail_high) are hand-keyed and hold a brief contact dwell around each
// impact u so the hammer's `strike` point lands within <= 2 cm of the nail under both overlap=0 and overlap=1.
import * as THREE from "../../vendor/three.module.js";
import { solveArm, solveLeg, ankleForPitch, dimsForRig, fkPose } from "../motion-ik.js";
import { qposeFromPose } from "../motion.js";
import { HUMAN_STAND as STAND } from "./human.js";

const DV = dimsForRig(null); // authoring skeleton (legs, shoulders)
const DD = dimsForRig("d"); // rig D: real chest & hand world positions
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

function toChest(pose, p, root = [0, 0]) {
  const F = fkPose(qposeFromPose(pose), DD);
  const v = V([p[0] - root[0], p[1], p[2] - root[1]]).sub(F.chestP).applyQuaternion(F.chestQ.clone().invert());
  return [v.x, v.y, v.z];
}

const armAt = (pose, side, p, pole, root) => armTo(side, toChest(pose, p, root), pole);

function wristFor(pose, side, arm, handQ) {
  const F = fkPose(qposeFromPose(pose), DD);
  const shQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(...arm["sh" + side], "XYZ"));
  const elQ = new THREE.Quaternion().setFromAxisAngle(X_AXIS, arm["el" + side]);
  const foreQ = F.chestQ.clone().multiply(shQ).multiply(elQ);
  const wq = foreQ.invert().multiply(handQ);
  _e.setFromQuaternion(wq, "XYZ");
  return [r3(_e.x), r3(_e.y), r3(_e.z)];
}

function legsTo(pelvisPos, pelvisRot, feet, toeOut = 0.12) {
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
  pelvisPos,
  pelvisRot,
  lowSpineRot: spine,
  upChestRot: chest,
  headRot: head,
  ...legsTo(pelvisPos, pelvisRot, feet, toeOut),
});

// Hammer `strike` anchor in handR local space (from hammer.mjs + items.js holdItem):
// grip_r=[0,0,0], axis=[0,0,1], palm=[1,0,0], strike=[0, 0.078, 0.250], FIST.R=[0.012, -0.071, 0], scale=DD.scale
const HAMMER_STRIKE_LOCAL = new THREE.Vector3(0.012, -0.071 + 0.078 / DD.scale, 0.250 / DD.scale);

function handBasisFromDirs(faceDir, shaftHint) {
  const Y = V(faceDir).normalize();
  const Z = V(shaftHint).addScaledVector(Y, -V(shaftHint).dot(Y)).normalize();
  const X = new THREE.Vector3().crossVectors(Y, Z).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
}

function hammerArmForStrike(bodyPose, strikeWorld, faceDir, shaftHint, pole = [-0.9, -0.35, -0.25]) {
  const handQ = handBasisFromDirs(faceDir, shaftHint);
  const wristTarget = V(strikeWorld).sub(HAMMER_STRIKE_LOCAL.clone().applyQuaternion(handQ));
  const arm = armAt(bodyPose, "R", [wristTarget.x, wristTarget.y, wristTarget.z], pole);
  return { ...arm, wristR: wristFor(bodyPose, "R", arm, handQ) };
}

function hammerArmForWrist(bodyPose, wristWorld, faceDir, shaftHint, pole = [-0.9, -0.35, -0.25]) {
  const handQ = handBasisFromDirs(faceDir, shaftHint);
  const arm = armAt(bodyPose, "R", wristWorld, pole);
  return { ...arm, wristR: wristFor(bodyPose, "R", arm, handQ) };
}

// ===================================================================================================================
// Row 52 — Fortify
// ===================================================================================================================

// 1. hold_board: two hands press a horizontal plank against an opening at chest height
// Hand R basis: X=(0,0,-1), Y=(0,1,0) up, Z=(+1,0,0) across toward Hand L (+0.52 m = grip_l)
const HOLD_BOARD_HAND_Q = new THREE.Quaternion().setFromRotationMatrix(
  new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, 0))
);
const HOLD_BOARD_BODY = (dx = 0, dz = 0, look = 0) =>
  body([dx, 0.85, -0.02 + dz], [0.06, 0, 0], [0.06, 0, 0], [0.06, 0, 0], [-0.08, look, 0]);
const holdBoardKey = (dy = 0, dz = 0, look = 0) => {
  const b = HOLD_BOARD_BODY(0, dz * 0.3, look);
  const rArm = armAt(b, "R", [-0.26, 1.18 + dy, 0.44 + dz], [-0.65, -0.7, -0.2]);
  return {
    ...b,
    ...armAt(b, "L", [0.26, 1.18 + dy, 0.44 + dz], [0.65, -0.7, -0.2]),
    ...rArm,
    wristL: [0.35, 0.25, -0.3],
    wristR: wristFor(b, "R", rArm, HOLD_BOARD_HAND_Q),
  };
};
const HOLD_BOARD = holdBoardKey(0, 0, 0);
const holdBoard = {
  name: "hold_board",
  label: "Giữ tấm ván ép vào khung cửa (hai tay)",
  kind: "pose",
  stand: true,
  dur: 2.8,
  base: HOLD_BOARD,
  contacts: BOTH,
  expr: "focused",
  hands: "grip",
  grab: { u: 0.08, hand: "L" },
  keys: [
    { u: 0, pose: holdBoardKey(0, 0, 0) },
    { u: 0.35, ease: "inOut", pose: holdBoardKey(0.005, 0.01, 0.1) },
    { u: 0.7, ease: "inOut", pose: holdBoardKey(-0.004, 0.004, -0.08) },
  ],
};

// 2. hammer_nail: left hand pins the board, right hand swings hammer (3 blows) onto the nail, then releases
const NAIL_MID = [0.02, 1.18, 0.46];
const hammerBody = (lean = 0, twist = 0) =>
  body([0, 0.845, -0.02], [0.06, 0, 0], [0.06 + lean * 0.4, twist * 0.4, 0], [0.08 + lean, twist, 0], [-0.1 - lean * 0.5, -twist * 0.4, 0]);
const withStandLift = (b) => ({ ...b, pelvisPos: [b.pelvisPos[0], b.pelvisPos[1] + AH, b.pelvisPos[2]] });
const pinBoardLeft = (b) => ({
  ...armAt(withStandLift(b), "L", [0.22, 1.18, 0.44], [0.7, -0.65, -0.2]),
  wristL: [0.35, 0.2, -0.35],
});
const hammerHitR = (b, nail = NAIL_MID, pole = [-0.9, -0.3, -0.25]) =>
  hammerArmForStrike(withStandLift(b), nail, [0.06, -0.04, 0.995], [-0.22, 0.96, 0.12], pole);
const hammerWindR = (b, wristPos = [-0.22, 1.24, 0.25], pole = [-0.9, -0.4, -0.25]) =>
  hammerArmForWrist(withStandLift(b), wristPos, [0.08, 0.68, 0.72], [-0.28, 0.65, -0.70], pole);

const hammerNail = {
  name: "hammer_nail",
  label: "Đóng đinh giữ ván (tay trái giữ, tay phải đóng 3 nhát)",
  kind: "oneshot",
  stand: true,
  dur: 2.3,
  base: STAND,
  previewFrom: "hold_board",
  contacts: BOTH,
  nail: NAIL_MID,
  release: { u: 0.84, hand: "L" },
  expr: [[0, "focused"], [0.18, "grim"], [0.84, "focused"]],
  hands: [[0, { L: "flat", R: "grip" }], [0.84, { L: "open", R: "grip" }]],
  events: [
    { u: 0.24, name: "hammer_nail" },
    { u: 0.48, name: "hammer_nail" },
    { u: 0.72, name: "hammer_nail" },
  ],
  keys: (() => {
    const k = [];
    const b0 = hammerBody(0, 0);
    k.push({ u: 0, pose: { ...STAND, ...STAND_ARMS } });
    // Left hand pins board, right hand draws hammer back for blow 1
    { const bw = hammerBody(-0.03, -0.1); k.push({ u: 0.11, ease: "out", pose: { ...bw, ...pinBoardLeft(bw), ...hammerWindR(bw) } }); }
    // Impact 1 (dwell covers [u - 0.065/dur, u + 0.01/dur] so overlap=0 and overlap=1 both hit exact nail)
    { const bh = hammerBody(0.04, 0.05); const h = { ...bh, ...pinBoardLeft(bh), ...hammerHitR(bh) }; k.push({ u: 0.21, ease: "in", pose: h }, { u: 0.245, pose: h }); }
    // Blow 2 windup + impact
    { const bw = hammerBody(-0.03, -0.09); k.push({ u: 0.35, ease: "out", pose: { ...bw, ...pinBoardLeft(bw), ...hammerWindR(bw, [-0.21, 1.25, 0.26]) } }); }
    { const bh = hammerBody(0.04, 0.05); const h = { ...bh, ...pinBoardLeft(bh), ...hammerHitR(bh) }; k.push({ u: 0.45, ease: "in", pose: h }, { u: 0.485, pose: h }); }
    // Blow 3 windup + impact
    { const bw = hammerBody(-0.03, -0.1); k.push({ u: 0.59, ease: "out", pose: { ...bw, ...pinBoardLeft(bw), ...hammerWindR(bw, [-0.22, 1.24, 0.25]) } }); }
    { const bh = hammerBody(0.05, 0.06); const h = { ...bh, ...pinBoardLeft(bh), ...hammerHitR(bh) }; k.push({ u: 0.69, ease: "in", pose: h }, { u: 0.725, pose: h }); }
    // Release left hand after final blow, recover to STAND
    k.push({ u: 0.84, ease: "inOut", pose: { ...b0, ...armAt(b0, "L", [0.22, 1.06, 0.34], [0.65, -0.8, -0.2]), ...hammerWindR(b0, [-0.2, 1.08, 0.26]) } });
    k.push({ u: 1, ease: "inOut", pose: { ...STAND, ...STAND_ARMS } });
    return k;
  })(),
};

// 3. hammer_nail_high: on tiptoe reaching overhead, 3 blows onto a high nail
const NAIL_HIGH = [0.0, 1.64, 0.42];
const HIGH_FEET = { L: [0.15, AH + 0.045, 0.0, 0.32], R: [-0.15, AH + 0.045, -0.12, 0.32] };
const highBody = (lean = 0, twist = 0, tip = 1) => {
  const fL = lerp3(FL, HIGH_FEET.L.slice(0, 3), tip);
  const fR = lerp3(FR, HIGH_FEET.R.slice(0, 3), tip);
  return body(
    [0, lerp(0.865, 0.905, tip), lerp(0, 0.01, tip)],
    [lerp(0.03, -0.02, tip), 0, 0],
    [lerp(0.04, -0.04 + lean * 0.4, tip), twist * 0.4, 0],
    [lerp(0.03, -0.04 + lean, tip), twist, 0],
    [lerp(-0.05, -0.34 - lean * 0.5, tip), -twist * 0.4, 0],
    { L: [...fL, lerp(0, 0.32, tip)], R: [...fR, lerp(0, 0.32, tip)] }
  );
};
const pinHighL = (b) => ({
  ...armAt(b, "L", [0.19, 1.60, 0.40], [0.65, -0.5, -0.2]),
  wristL: [0.3, 0.2, -0.3],
});
const hammerHighHitR = (b) =>
  hammerArmForStrike(b, NAIL_HIGH, [0.05, 0.08, 0.995], [-0.22, 0.96, -0.05], [-0.9, -0.25, -0.25]);
const hammerHighWindR = (b) =>
  hammerArmForWrist(b, [-0.22, 1.48, 0.24], [0.06, 0.72, 0.69], [-0.26, 0.58, -0.76], [-0.9, -0.3, -0.25]);

const hammerNailHigh = {
  name: "hammer_nail_high",
  label: "Nhón chân đóng đinh trên cao (quá đầu)",
  kind: "oneshot",
  stand: true,
  dur: 2.4,
  base: STAND,
  previewFrom: "hold_board",
  contacts: BOTH,
  nail: NAIL_HIGH,
  release: { u: 0.84, hand: "L" },
  expr: [[0, "focused"], [0.18, "grim"], [0.85, "focused"]],
  hands: [[0, { L: "flat", R: "grip" }], [0.84, { L: "open", R: "grip" }]],
  events: [
    { u: 0.24, name: "hammer_nail" },
    { u: 0.48, name: "hammer_nail" },
    { u: 0.72, name: "hammer_nail" },
  ],
  keys: (() => {
    const k = [];
    k.push({ u: 0, pose: { ...STAND, ...STAND_ARMS } });
    { const bw = highBody(-0.02, -0.08, 1); k.push({ u: 0.12, ease: "out", pose: { ...bw, ...pinHighL(bw), ...hammerHighWindR(bw) } }); }
    { const bh = highBody(0.03, 0.04, 1); const h = { ...bh, ...pinHighL(bh), ...hammerHighHitR(bh) }; k.push({ u: 0.21, ease: "in", pose: h }, { u: 0.245, pose: h }); }
    { const bw = highBody(-0.02, -0.08, 1); k.push({ u: 0.35, ease: "out", pose: { ...bw, ...pinHighL(bw), ...hammerHighWindR(bw) } }); }
    { const bh = highBody(0.03, 0.04, 1); const h = { ...bh, ...pinHighL(bh), ...hammerHighHitR(bh) }; k.push({ u: 0.45, ease: "in", pose: h }, { u: 0.485, pose: h }); }
    { const bw = highBody(-0.02, -0.08, 1); k.push({ u: 0.59, ease: "out", pose: { ...bw, ...pinHighL(bw), ...hammerHighWindR(bw) } }); }
    { const bh = highBody(0.04, 0.05, 1); const h = { ...bh, ...pinHighL(bh), ...hammerHighHitR(bh) }; k.push({ u: 0.69, ease: "in", pose: h }, { u: 0.725, pose: h }); }
    { const br = highBody(0, 0, 0.4); k.push({ u: 0.85, ease: "inOut", pose: { ...br, ...armAt(br, "L", [0.18, 1.15, 0.3], [0.6, -0.8, -0.2]), ...hammerWindR(br, [-0.18, 1.12, 0.25]) } }); }
    k.push({ u: 1, ease: "inOut", pose: { ...STAND, ...STAND_ARMS } });
    return k;
  })(),
};

// 4. wedge_chair: tilt and jam a chair under a door handle, shove it tight, release
const wedgeChair = {
  name: "wedge_chair",
  label: "Chèn ghế dưới tay nắm cửa",
  kind: "oneshot",
  stand: true,
  dur: 2.2,
  base: STAND,
  contacts: BOTH,
  grab: { u: 0.10, hand: "R" },
  release: { u: 0.74, hand: "R" },
  expr: "focused",
  hands: [[0, "open"], [0.10, "grip"], [0.74, "open"]],
  events: [{ u: 0.34, name: "chair_set" }, { u: 0.56, name: "shove" }],
  keys: (() => {
    const k = [];
    k.push({ u: 0, pose: { ...STAND, ...STAND_ARMS } });
    // Take chair sides at waist height
    {
      const b = body([0, 0.82, -0.02], [0.14, 0, 0], [0.12, 0, 0], [0.08, 0, 0], [-0.14, 0, 0]);
      k.push({ u: 0.16, ease: "inOut", pose: { ...b, ...armAt(b, "L", [0.22, 0.88, 0.34], [0.7, -0.8, -0.2]), ...armAt(b, "R", [-0.22, 0.88, 0.34], [-0.7, -0.8, -0.2]) } });
    }
    // Tilt chair backrest under door handle (~0.98 m)
    {
      const b = body([0, 0.79, 0.01], [0.22, 0, 0], [0.16, 0, 0], [0.12, 0, 0], [-0.22, 0, 0]);
      k.push({ u: 0.36, ease: "inOut", pose: { ...b, ...armAt(b, "L", [0.21, 0.98, 0.45], [0.7, -0.7, -0.2]), ...armAt(b, "R", [-0.21, 0.98, 0.45], [-0.7, -0.7, -0.2]) } });
    }
    // Firm shove downward-forward to jam chair legs against floor
    {
      const b = body([0, 0.75, 0.04], [0.28, 0, 0], [0.20, 0, 0], [0.14, 0, 0], [-0.28, 0, 0]);
      k.push({ u: 0.56, ease: "in", pose: { ...b, ...armAt(b, "L", [0.20, 0.86, 0.48], [0.7, -0.7, -0.2]), ...armAt(b, "R", [-0.20, 0.86, 0.48], [-0.7, -0.7, -0.2]), wristL: [0.2, 0, -0.4], wristR: [0.2, 0, 0.4] } });
    }
    // Release and step/lean back slightly
    {
      const b = body([0, 0.84, -0.02], [0.08, 0, 0], [0.06, 0, 0], [0.06, 0, 0], [-0.08, 0, 0]);
      k.push({ u: 0.76, ease: "out", pose: { ...b, ...armAt(b, "L", [0.22, 0.92, 0.28], [0.6, -0.8, -0.2]), ...armAt(b, "R", [-0.22, 0.92, 0.28], [-0.6, -0.8, -0.2]) } });
    }
    k.push({ u: 1, ease: "inOut", pose: { ...STAND, ...STAND_ARMS } });
    return k;
  })(),
};

// 5. tip_furniture: step in, brace palms high on a cabinet/shelf, shove hard to tip it over onto its side
const TIP_ROOT = [{ u: 0.08, z: 0 }, { u: 0.54, z: 0.28, ease: "inOut" }, { u: 0.82, z: 0.22, ease: "out" }, { u: 1, z: 0.22 }];
const tipFeet = (u) => {
  const fl = u < 0.14 ? FL : u < 0.34 ? lerp3(FL, [0.16, AH, 0.26], smooth((u - 0.14) / 0.20)) : [0.16, AH, 0.26];
  const fr = u < 0.36 ? FR : u < 0.56 ? lerp3(FR, [-0.17, AH, 0.02], smooth((u - 0.36) / 0.20)) : [-0.17, AH, 0.02];
  const lift = (a, b) => (u > a && u < b ? 0.08 * Math.sin((Math.PI * (u - a)) / (b - a)) : 0);
  return { L: [fl[0], fl[1] + lift(0.14, 0.34), fl[2]], R: [fr[0], fr[1] + lift(0.36, 0.56), fr[2]] };
};
const rootAt = (keys, u) => {
  if (u <= keys[0].u) return [keys[0].x ?? 0, keys[0].z ?? 0];
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i], b = keys[i + 1];
    if (u <= b.u) {
      const k = (u - a.u) / (b.u - a.u);
      const s = b.ease === "inOut" ? smooth(k) : k;
      return [lerp(a.x ?? 0, b.x ?? 0, s), lerp(a.z ?? 0, b.z ?? 0, s)];
    }
  }
  const L = keys[keys.length - 1];
  return [L.x ?? 0, L.z ?? 0];
};
const tipFurniture = {
  name: "tip_furniture",
  label: "Đẩy lật tủ / kệ chắn cửa",
  kind: "oneshot",
  dur: 2.0,
  base: STAND,
  root: TIP_ROOT,
  contacts: { L: [[0, 0.14], [0.34, 1]], R: [[0, 0.36], [0.56, 1]] },
  expr: [[0, "grim"], [0.32, "shout"], [0.76, "grim"]],
  hands: "flat",
  events: [{ u: 0.20, name: "brace" }, { u: 0.42, name: "shove" }, { u: 0.72, name: "crash" }],
  keys: (() => {
    const k = [];
    const at = (u, ease, pelvis, rot, spine, chest, head, handL, handR) => {
      const r = rootAt(TIP_ROOT, u);
      const f = tipFeet(u);
      const feet = { L: [f.L[0] - r[0], f.L[1], f.L[2] - r[1]], R: [f.R[0] - r[0], f.R[1], f.R[2] - r[1]] };
      const b = body(pelvis, rot, spine, chest, head, feet);
      k.push({
        u,
        ...(ease ? { ease } : {}),
        pose: {
          ...b,
          ...armAt(b, "L", handL, [0.7, -0.7, -0.2]),
          ...armAt(b, "R", handR, [-0.7, -0.7, -0.2]),
          wristL: [0.1, 0, -0.4],
          wristR: [0.1, 0, 0.4],
        },
      });
    };
    k.push({ u: 0, pose: { ...STAND, ...STAND_ARMS } });
    // Brace palms on upper cabinet face, coil hips back (hands well forward of head sphere)
    at(0.20, "out", [0, 0.82, -0.04], [0.10, 0, 0], [0.08, 0, 0], [0.06, 0, 0], [-0.12, 0, 0], [0.22, 1.24, 0.48], [-0.22, 1.24, 0.48]);
    // Drive forward through arms as cabinet tips past balance point
    at(0.44, "in", [0, 0.80, 0.05], [0.14, 0, 0], [0.12, 0, 0], [0.10, 0, 0], [-0.18, 0, 0], [0.22, 1.26, 0.62], [-0.22, 1.26, 0.62]);
    // Follow-through extended push
    at(0.62, "out", [0, 0.79, 0.06], [0.16, 0, 0], [0.14, 0, 0], [0.12, 0, 0], [-0.20, 0, 0], [0.22, 1.18, 0.64], [-0.22, 1.18, 0.64]);
    // Recover upright watching it crash
    {
      const r = rootAt(TIP_ROOT, 1);
      const f = tipFeet(1);
      const feet = { L: [f.L[0] - r[0], f.L[1], f.L[2] - r[1]], R: [f.R[0] - r[0], f.R[1], f.R[2] - r[1]] };
      k.push({ u: 1, ease: "inOut", pose: { ...body(STAND.pelvisPos, STAND.pelvisRot, STAND.lowSpineRot, STAND.upChestRot, STAND.headRot, feet), ...STAND_ARMS } });
    }
    return k;
  })(),
};

// 6. stack_lift: bend/squat to grab a chair or crate low, lift it high onto a barricade pile, set down
const STACK_SQUAT = (s) =>
  body(
    [0, lerp(0.865, 0.56, s), lerp(0, -0.09, s)],
    [lerp(0.03, 0.48, s), 0, 0],
    [lerp(0.04, 0.20, s), 0, 0],
    [lerp(0.03, 0.14, s), 0, 0],
    [lerp(-0.05, -0.44, s), 0, 0],
    { L: FL, R: FR },
    lerp(0.12, 0.34, s)
  );
const stackLift = {
  name: "stack_lift",
  label: "Nhấc ghế / thùng xếp chồng lên đống chắn",
  kind: "oneshot",
  dur: 2.2,
  base: STAND,
  contacts: BOTH,
  grab: { u: 0.24, hand: "R" },
  release: { u: 0.74, hand: "R" },
  expr: [[0, "focused"], [0.36, "grim"], [0.80, "focused"]],
  hands: [[0, "open"], [0.22, "grip"], [0.76, "open"]],
  events: [{ u: 0.24, name: "grab" }, { u: 0.44, name: "strain" }, { u: 0.74, name: "set_down" }],
  keys: (() => {
    const k = [];
    k.push({ u: 0, pose: { ...STAND, ...STAND_ARMS } });
    // Squat and grab low crate/chair
    {
      const b = STACK_SQUAT(1);
      k.push({ u: 0.24, ease: "inOut", pose: { ...b, ...armAt(b, "L", [0.20, 0.52, 0.40], [0.7, -0.6, -0.3]), ...armAt(b, "R", [-0.20, 0.52, 0.40], [-0.7, -0.6, -0.3]), wristL: [0, 0, -0.8], wristR: [0, 0, 0.8] } });
    }
    // Heave up through chest height
    {
      const b = STACK_SQUAT(0.25);
      k.push({ u: 0.46, ease: "inOut", pose: { ...b, ...armAt(b, "L", [0.20, 1.02, 0.36], [0.7, -0.7, -0.2]), ...armAt(b, "R", [-0.20, 1.02, 0.36], [-0.7, -0.7, -0.2]), wristL: [0, 0, -0.7], wristR: [0, 0, 0.7] } });
    }
    // Lift onto pile (~1.32 m) and nudge forward
    {
      const b = body([0, 0.87, 0.02], [-0.04, 0, 0], [0.02, 0, 0], [0.02, 0, 0], [-0.14, 0, 0]);
      k.push({ u: 0.66, ease: "out", pose: { ...b, ...armAt(b, "L", [0.19, 1.32, 0.43], [0.7, -0.7, -0.2]), ...armAt(b, "R", [-0.19, 1.32, 0.43], [-0.7, -0.7, -0.2]), wristL: [0.1, 0, -0.5], wristR: [0.1, 0, 0.5] } });
    }
    // Set down & release
    {
      const b = body([0, 0.85, 0.01], [0.04, 0, 0], [0.06, 0, 0], [0.04, 0, 0], [-0.10, 0, 0]);
      k.push({ u: 0.76, pose: { ...b, ...armAt(b, "L", [0.20, 1.24, 0.42], [0.7, -0.7, -0.2]), ...armAt(b, "R", [-0.20, 1.24, 0.42], [-0.7, -0.7, -0.2]) } });
    }
    k.push({ u: 1, ease: "inOut", pose: { ...STAND, ...STAND_ARMS } });
    return k;
  })(),
};

// 7. test_barricade: two firm shoves against the finished barricade to test it
const testKey = (push = 0) => {
  const b = body([0, 0.84 - push * 0.02, -0.03 + push * 0.05], [0.10 + push * 0.10, 0, 0], [0.08 + push * 0.06, 0, 0], [0.08 + push * 0.06, 0, 0], [-0.14 - push * 0.06, 0, 0]);
  return {
    ...b,
    ...armAt(b, "L", [0.18, 1.12, 0.42 + push * 0.03], [0.65, -0.8, -0.2]),
    ...armAt(b, "R", [-0.18, 1.12, 0.42 + push * 0.03], [-0.65, -0.8, -0.2]),
    wristL: [0.2, 0, -0.3],
    wristR: [0.2, 0, 0.3],
  };
};
const testBarricade = {
  name: "test_barricade",
  label: "Đẩy thử chướng ngại vật hai lần",
  kind: "oneshot",
  stand: true,
  dur: 1.6,
  base: STAND,
  contacts: BOTH,
  expr: "focused",
  hands: "flat",
  events: [{ u: 0.30, name: "shove" }, { u: 0.64, name: "shove" }],
  keys: [
    { u: 0, pose: { ...STAND, ...STAND_ARMS } },
    { u: 0.16, ease: "out", pose: testKey(-0.2) },
    { u: 0.30, ease: "in", pose: testKey(1.0) },
    { u: 0.46, ease: "inOut", pose: testKey(-0.15) },
    { u: 0.64, ease: "in", pose: testKey(1.05) },
    { u: 0.80, ease: "out", pose: testKey(0.1) },
    { u: 1, ease: "inOut", pose: { ...STAND, ...STAND_ARMS } },
  ],
};

// 8. peek_gap: lean cautiously forward, hands resting on board edges, eye peering through a slit between boards
const peekKey = (yaw = 0, dy = 0) => {
  const b = body([0, 0.825 + dy, 0.01], [0.16, 0, 0], [0.14, yaw * 0.25, 0], [0.14, yaw * 0.35, 0], [-0.26, yaw, 0.12]);
  return {
    ...b,
    ...armAt(b, "L", [0.22, 1.05, 0.39], [0.7, -0.8, -0.2]),
    ...armAt(b, "R", [-0.22, 1.24, 0.39], [-0.7, -0.8, -0.2]),
    wristL: [0.25, 0, -0.3],
    wristR: [0.25, 0, 0.3],
  };
};
const PEEK_GAP = peekKey(0, 0);
const peekGap = {
  name: "peek_gap",
  label: "Ghét mắt nhìn qua khe giữa các tấm ván",
  kind: "pose",
  stand: true,
  dur: 3.4,
  base: PEEK_GAP,
  contacts: BOTH,
  expr: "focused",
  hands: "flat",
  keys: [
    { u: 0, pose: peekKey(0, 0) },
    { u: 0.35, ease: "inOut", pose: peekKey(0.18, 0.004) },
    { u: 0.72, ease: "inOut", pose: peekKey(-0.14, -0.003) },
  ],
};

// ===================================================================================================================
// Row 53 — Chains & ties
// ===================================================================================================================

// 9. chain_handles: wrap a chain round two door handles (2 turns), then snap a padlock shut
const chainBody = (lean = 0, twist = 0) =>
  body([0, 0.835, -0.01], [0.10 + lean, 0, 0], [0.10, twist * 0.4, 0], [0.10, twist, 0], [-0.14, -twist * 0.3, 0]);
const chainHandles = {
  name: "chain_handles",
  label: "Quấn xích quanh hai tay nắm cửa (2 vòng) và bấm khóa",
  kind: "oneshot",
  stand: true,
  dur: 3.0,
  base: STAND,
  contacts: BOTH,
  grab: { u: 0.08, hand: "R" },
  release: { u: 0.84, hand: "R" },
  expr: "focused",
  hands: [[0, "open"], [0.08, "grip"], [0.84, "open"]],
  events: [
    { u: 0.30, name: "chain_wrap" },
    { u: 0.54, name: "chain_wrap" },
    { u: 0.76, name: "padlock_click" },
  ],
  keys: (() => {
    const k = [];
    const steadyL = (b, dx = 0) => armAt(b, "L", [0.08 + dx, 0.96, 0.41], [0.65, -0.8, -0.2]);
    const wrap = (u, cx, cy, cz, tw = 0) => {
      const b = chainBody(0.02, tw);
      k.push({ u, ease: "inOut", pose: { ...b, ...steadyL(b), ...armAt(b, "R", [cx, cy, cz], [-0.65, -0.8, -0.2]), wristL: [0.1, 0, -0.3], wristR: [0.1, 0, 0.3] } });
    };
    k.push({ u: 0, pose: { ...STAND, ...STAND_ARMS } });
    // Bring chain to handles
    wrap(0.10, -0.10, 0.96, 0.40, -0.04);
    // Turn 1 around handles (over -> left -> under -> right)
    wrap(0.20, 0.02, 1.05, 0.43, 0.05);
    wrap(0.28, 0.11, 0.95, 0.44, 0.08);
    wrap(0.35, -0.09, 0.89, 0.39, -0.06);
    // Turn 2 around handles
    wrap(0.44, 0.02, 1.05, 0.43, 0.05);
    wrap(0.52, 0.11, 0.95, 0.44, 0.08);
    wrap(0.60, -0.08, 0.91, 0.39, -0.04);
    // Meet in front to thread & click padlock shut
    {
      const b = chainBody(0.04, 0);
      const clickPose = { ...b, ...armAt(b, "L", [0.05, 0.97, 0.41], [0.65, -0.8, -0.2]), ...armAt(b, "R", [-0.05, 0.97, 0.41], [-0.65, -0.8, -0.2]), wristL: [0.2, 0, -0.3], wristR: [0.2, 0, 0.3] };
      k.push({ u: 0.72, ease: "inOut", pose: clickPose }, { u: 0.78, pose: clickPose });
    }
    // Light tug to test lock & release
    {
      const b = chainBody(-0.02, 0);
      k.push({ u: 0.85, ease: "out", pose: { ...b, ...armAt(b, "L", [0.06, 0.95, 0.34], [0.65, -0.8, -0.2]), ...armAt(b, "R", [-0.06, 0.95, 0.34], [-0.65, -0.8, -0.2]) } });
    }
    k.push({ u: 1, ease: "inOut", pose: { ...STAND, ...STAND_ARMS } });
    return k;
  })(),
};

// 10. tie_rope: tie a knot at waist height, then pull both ends tight
const tieRope = {
  name: "tie_rope",
  label: "Thắt nút dây thừng ngang hông",
  kind: "oneshot",
  stand: true,
  dur: 2.2,
  base: STAND,
  contacts: BOTH,
  grab: { u: 0.08, hand: "R" },
  release: { u: 0.82, hand: "R" },
  expr: "focused",
  hands: [[0, "open"], [0.08, "pinch"], [0.58, "grip"], [0.82, "open"]],
  events: [{ u: 0.36, name: "rope_loop" }, { u: 0.68, name: "knot_tight" }],
  keys: (() => {
    const k = [];
    const tie = (u, lx, ly, lz, rx, ry, rz, lean = 0.08) => {
      const b = body([0, 0.85, 0], [0.06, 0, 0], [lean, 0, 0], [lean, 0, 0], [-0.18, 0, 0]);
      k.push({ u, ease: "inOut", pose: { ...b, ...armAt(b, "L", [lx, ly, lz], [0.65, -0.8, -0.2]), ...armAt(b, "R", [rx, ry, rz], [-0.65, -0.8, -0.2]), wristL: [0.2, -0.2, -0.3], wristR: [0.2, 0.2, 0.3] } });
    };
    k.push({ u: 0, pose: { ...STAND, ...STAND_ARMS } });
    tie(0.14, 0.07, 0.92, 0.37, -0.07, 0.92, 0.37);
    // Cross & thread loop
    tie(0.32, -0.02, 0.95, 0.38, 0.04, 0.90, 0.38);
    tie(0.48, 0.06, 0.92, 0.39, -0.05, 0.95, 0.37);
    // Pull both ends sharply outward to cinch knot
    tie(0.68, 0.24, 0.93, 0.33, -0.24, 0.93, 0.33, 0.04);
    tie(0.80, 0.20, 0.91, 0.34, -0.20, 0.91, 0.34, 0.05);
    k.push({ u: 1, ease: "inOut", pose: { ...STAND, ...STAND_ARMS } });
    return k;
  })(),
};

// 11. tape_wrap: wrap duct tape round a handle / wrist (2 orbits) and tear strip
const tapeWrap = {
  name: "tape_wrap",
  label: "Quấn băng keo quanh tay nắm / cổ tay",
  kind: "oneshot",
  stand: true,
  dur: 2.4,
  base: STAND,
  contacts: BOTH,
  grab: { u: 0.08, hand: "R" },
  release: { u: 0.84, hand: "R" },
  expr: "focused",
  hands: [[0, "open"], [0.08, "grip"], [0.84, "open"]],
  events: [
    { u: 0.34, name: "tape_pull" },
    { u: 0.62, name: "tape_pull" },
    { u: 0.78, name: "tape_tear" },
  ],
  keys: (() => {
    const k = [];
    const b0 = body([0, 0.85, 0], [0.06, 0, 0], [0.08, 0, 0], [0.08, 0, 0], [-0.16, 0, 0]);
    const wrapAt = (u, rx, ry, rz, tw = 0) => {
      const b = body([0, 0.85, 0], [0.06, 0, 0], [0.08, tw * 0.3, 0], [0.08, tw, 0], [-0.16, -tw * 0.3, 0]);
      k.push({
        u,
        ease: "inOut",
        pose: {
          ...b,
          ...armAt(b, "L", [0.06, 1.00, 0.36], [0.65, -0.8, -0.2]),
          ...armAt(b, "R", [rx, ry, rz], [-0.65, -0.8, -0.2]),
          wristL: [0.1, 0, -0.3],
          wristR: [0.15, 0, 0.3],
        },
      });
    };
    k.push({ u: 0, pose: { ...STAND, ...STAND_ARMS } });
    // Orbit 1 around [0.06, 1.00, 0.36]
    wrapAt(0.12, -0.05, 1.01, 0.36, -0.04);
    wrapAt(0.24, 0.05, 1.09, 0.40, 0.04);
    wrapAt(0.34, 0.14, 0.99, 0.37, 0.07);
    wrapAt(0.42, 0.04, 0.91, 0.33, 0.02);
    // Orbit 2
    wrapAt(0.52, -0.05, 1.01, 0.37, -0.04);
    wrapAt(0.62, 0.06, 1.09, 0.40, 0.04);
    // Pull out & tear strip, press flat
    wrapAt(0.76, -0.14, 0.94, 0.33, -0.05);
    wrapAt(0.84, 0.02, 0.99, 0.35, 0.0);
    k.push({ u: 1, ease: "inOut", pose: { ...b0, ...STAND_ARMS } });
    return k;
  })(),
};

export const SURVIVAL_FORTIFY_CLIPS = [
  holdBoard,
  hammerNail,
  hammerNailHigh,
  wedgeChair,
  tipFurniture,
  stackLift,
  testBarricade,
  peekGap,
  chainHandles,
  tieRope,
  tapeWrap,
];
