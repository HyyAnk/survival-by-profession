// H3 motion core, part 2: skeleton dimensions, forward kinematics and the analytic correctors
// (two-bone leg / arm IK, foot pitch, body-on-ground). Pure math in FIGURE SPACE = the figure root's local
// frame before its scale, yaw and position (y up, +z = the figure's front, +x = its left). No scene graph.
import * as THREE from "../vendor/three.module.js";
import { clamp } from "./motion.js";
import { SHOE, footRotation, fitAnkle } from "./foot-contact.js";

const V3 = THREE.Vector3;
const Q4 = THREE.Quaternion;
const X_AXIS = new V3(1, 0, 0);
const _m = new THREE.Matrix4();

/** Leg length the clips are authored for (rig v2). Strides and root motion scale with dims.legLen / REF_LEG. */
export const REF_LEG = 0.44;

// Per rig look: leg share, head radius, body contact radii (how thick the body is where it can lie on the ground)
const RIG_BUILD = {
  // v2 = the reference skeleton the clips are authored on (no figure is built with it since 2026-12-10)
  v2: { legK: 1.0, headR: 0.175 * 1.11, chestR: 0.05, pelvisR: 0.045, limbR: 0.032, handR: 0.035, refTop: null },
  v3d: { legK: 0.9, headR: 0.215, chestR: 0.1, pelvisR: 0.098, limbR: 0.052, handR: 0.05 },
};

/**
 * Skeleton dimensions for a cast entry without building a figure (node tools, tests).
 * `rig` = null for the clips' reference skeleton; anything else (a cast "rig" or nothing) = rig3 D, the only figure.
 */
export function dimsForRig(rig, cfg = {}) {
  // null = the REFERENCE skeleton the clips are authored on (old rig v2 proportions — the clips' own `dimsForRig(null)`);
  // anything else (a cast `rig`, or none) = the figure itself: rig3 D, the only H3 figure since 2026-12-10
  const key = rig === null ? "v2" : "v3d";
  const B = RIG_BUILD[key] || RIG_BUILD.v2;
  const legLen = REF_LEG * B.legK;
  const s0 = -2 * (REF_LEG - legLen);
  const height = cfg.height ?? 1;
  // (headR above already includes the outline hull)
  const scale = key === "v2" ? height : (height * 1.834) / (1.64 + B.headR + s0);
  const zombie = !!cfg.zombie && key !== "v2";
  return {
    rig: key, scale, s0, legLen, hipX: 0.095, spineLen: 0.26, chestH: 0.28, headUp: 0.22,
    shL: new V3(0.15, 0.22, 0), shR: new V3(-0.15, 0.22, 0), arm1: 0.28, arm2: 0.26,
    neckQ: new Q4().setFromAxisAngle(X_AXIS, zombie ? 0.38 : 0),
    ...SHOE,
    headR: B.headR, chestR: B.chestR, pelvisR: B.pelvisR, limbR: B.limbR, handR: B.handR,
    k: legLen / REF_LEG,
  };
}

/** The same, read from a built figure (authoritative for the skeleton; radii from the rig look). */
export function dimsFromFig(fig, cfg = {}) {
  const key = "v3d";   // every built figure is rig3 D (fig.rig "v3d")
  const B = RIG_BUILD.v3d;
  const stance = fig.pelvis.parent;
  const neckBase = fig.neck.parent === fig.upperChest ? fig.neck : fig.neck.parent;
  const legLen = -fig.kneeL.position.y;
  return {
    rig: key, scale: fig.root.scale.x, s0: stance === fig.root ? 0 : stance.position.y, legLen,
    hipX: fig.hipL.position.x, spineLen: fig.upperChest.position.y, chestH: neckBase.position.y, headUp: fig.head.position.y,
    shL: fig.shoulderL.position.clone(), shR: fig.shoulderR.position.clone(), arm1: -fig.elbowL.position.y, arm2: -fig.handL.position.y,
    neckQ: neckBase === fig.neck ? new Q4() : neckBase.quaternion.clone(),
    ...SHOE,
    headR: B.headR, chestR: B.chestR, pelvisR: B.pelvisR, limbR: B.limbR, handR: B.handR,
    k: legLen / REF_LEG,
  };
}

// ---------------------------------------------------------------------------
// Forward kinematics (figure space)
// ---------------------------------------------------------------------------
const rx = (a) => new Q4().setFromAxisAngle(X_AXIS, a);

/** Positions + world (figure-space) orientations of every joint of pose P. */
export function fkPose(P, D) {
  const F = {};
  F.pelvisP = new V3(P.pos.pelvisPos.x, P.pos.pelvisPos.y + D.s0, P.pos.pelvisPos.z);
  F.pelvisQ = P.q.pelvisRot.clone();
  F.spineQ = F.pelvisQ.clone().multiply(P.q.lowSpineRot);
  F.chestP = new V3(0, D.spineLen, 0).applyQuaternion(F.spineQ).add(F.pelvisP);
  F.chestQ = F.spineQ.clone().multiply(P.q.upChestRot);
  F.neckP = new V3(0, D.chestH, 0).applyQuaternion(F.chestQ).add(F.chestP);
  F.neckQ = F.chestQ.clone().multiply(D.neckQ);
  F.headP = new V3(0, D.headUp, 0).applyQuaternion(F.neckQ).add(F.neckP);
  F.headQ = F.neckQ.clone().multiply(P.q.headRot);
  for (const s of ["L", "R"]) {
    const shP = D["sh" + s].clone().applyQuaternion(F.chestQ).add(F.chestP);
    const shQ = F.chestQ.clone().multiply(P.q["sh" + s]);
    const elP = new V3(0, -D.arm1, 0).applyQuaternion(shQ).add(shP);
    const elQ = shQ.clone().multiply(rx(P.n["el" + s]));
    const haP = new V3(0, -D.arm2, 0).applyQuaternion(elQ).add(elP);
    F["sh" + s + "P"] = shP; F["sh" + s + "Q"] = shQ; F["el" + s + "P"] = elP; F["el" + s + "Q"] = elQ; F["ha" + s + "P"] = haP;
    F["ha" + s + "Q"] = elQ.clone().multiply(P.q["wrist" + s]);
    const sign = s === "L" ? 1 : -1;
    const hipP = new V3(sign * D.hipX, 0, 0).applyQuaternion(F.pelvisQ).add(F.pelvisP);
    const hipQ = F.pelvisQ.clone().multiply(P.q["hip" + s]);
    const knP = new V3(0, -D.legLen, 0).applyQuaternion(hipQ).add(hipP);
    const knQ = hipQ.clone().multiply(rx(P.n["knee" + s]));
    const anP = new V3(0, -D.legLen, 0).applyQuaternion(knQ).add(knP);
    const ftQ = footRotation(knQ, P.n["ankle" + s], P.n["ankleRoll" + s]);
    F["hip" + s + "P"] = hipP; F["hip" + s + "Q"] = hipQ; F["kn" + s + "P"] = knP; F["kn" + s + "Q"] = knQ; F["an" + s + "P"] = anP; F["ft" + s + "Q"] = ftQ;
  }
  return F;
}

/** Toe-down angle of a foot (rad, 0 = flat) and its heading (rad about y, 0 = +z) from its world orientation. */
export function footPitchYaw(ftQ) {
  const f = new V3(0, 0, 1).applyQuaternion(ftQ);
  return { pitch: Math.asin(clamp(-f.y, -1, 1)), yaw: Math.atan2(f.x, f.z), flat: Math.hypot(f.x, f.z) };
}

/** Lowest point of a foot under its ankle joint for a toe-down angle (sole, toe or heel on the ground). */
export function ankleFloorHeight(D, pitch) {
  const c = Math.cos(pitch);
  return D.ankleH * c + (pitch > 0 ? D.footFwd : D.footBack) * Math.abs(Math.sin(pitch));
}

// ---------------------------------------------------------------------------
// Two-bone IK
// ---------------------------------------------------------------------------
function basisQuat(x, y, z) {
  return new Q4().setFromRotationMatrix(_m.makeBasis(x, y, z));
}

/**
 * Leg: hip at `hip`, ankle wanted at `target`, the knee points toward `pole` (a direction, about the foot's heading).
 * Returns the hip's world orientation, the knee angle (>= 0) and the ankle position actually reached.
 */
export function solveLeg(hip, target, pole, L) {
  const dir = target.clone().sub(hip);
  let d = dir.length();
  if (d < 1e-6) {
    dir.set(0, -1, 0);
    d = 1e-6;
  }
  dir.multiplyScalar(1 / d);
  const dc = clamp(d, 0.12 * L, 2 * L * 0.9995);
  const cosA = clamp(dc / (2 * L), -1, 1); // equal bones
  const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
  const p = pole.clone().addScaledVector(dir, -pole.dot(dir));
  if (p.lengthSq() < 1e-8) p.set(0, 0, 1).addScaledVector(dir, -dir.z);
  if (p.lengthSq() < 1e-8) p.set(1, 0, 0);
  p.normalize();
  const u = dir.clone().multiplyScalar(cosA).addScaledVector(p, sinA).normalize(); // thigh
  const y = u.clone().negate();
  // local +z of the thigh = toward the pole side (the shin folds back, away from it)
  const z = p.clone().addScaledVector(u, -p.dot(u)).normalize();
  const x = new V3().crossVectors(y, z).normalize();
  z.crossVectors(x, y).normalize();
  const knee = Math.PI - 2 * Math.asin(clamp(dc / (2 * L), 0, 1));
  return { q: basisQuat(x, y, z), knee, reach: hip.clone().addScaledVector(dir, dc), stretched: d > dc + 1e-6 };
}

// Re-solve the knee after lifting a heel or a low edge. Keep x/z locked,
// and never accumulate corrections across frames or mutate the authored pose.
export function solveFoot(D, hip, goal, pole, groundK) {
  const target = goal.pos.clone();
  const load = (1 - groundK) * (1 - THREE.MathUtils.smoothstep(
    target.y - goal.surface - D.ankleH, 0.025, 0.26));
  let follow;
  for (let pass = 0; ; pass++) {
    const leg = solveLeg(hip, target, pole, D.legLen);
    const shin = leg.q.clone().multiply(rx(leg.knee));
    // Pitch has two inverse solutions. Near horizontal or inverted shins
    // (rolls, falls, swimming) the closest branch flips. Fade to the keyed
    // local ankle instead, without depending on the previous rendered frame.
    const upright = 1 - 2 * (shin.x * shin.x + shin.z * shin.z);
    const free = 0.45 * THREE.MathUtils.smoothstep(upright, -0.15, 0.55);
    follow ??= THREE.MathUtils.lerp(free, 1, goal.w) * load;
    const hinge = ankleForPitch(shin, goal.pitch);
    const angle = THREE.MathUtils.lerp(goal.authored, hinge, follow);
    const ankle = fitAnkle(D, shin, angle, load, goal.normal);
    const lift = goal.surface + ankle.height - leg.reach.y;
    if (lift < 0.00005 || pass === 12) return { ...leg, ...ankle };
    target.y += lift;
  }
}

/** Ankle hinge angle that gives the foot a wanted toe-down angle, for a shin with world orientation knQ. */
export function ankleForPitch(knQ, pitch) {
  const yy = new V3(0, 1, 0).applyQuaternion(knQ).y;
  const zy = new V3(0, 0, 1).applyQuaternion(knQ).y;
  const R = Math.hypot(yy, zy);
  if (R < 1e-6) return 0;
  // Use the sole-down branch through horizontal. When inverted, blend
  // towards neutral instead of switching between opposite hinge limits.
  const angle = Math.atan2(zy, Math.max(0, yy)) + Math.asin(clamp(Math.sin(pitch) / R, -1, 1));
  return clamp(angle, -1.3, 1.4) * THREE.MathUtils.smoothstep(yy, -0.65, 0);
}

/**
 * Arm: shoulder at `sh`, wrist wanted at `target`, the elbow leans toward `pole` (a direction).
 * Returns the shoulder's world orientation and the elbow angle (<= 0).
 */
export function solveArm(sh, target, pole, L1, L2) {
  const dir = target.clone().sub(sh);
  let d = dir.length();
  if (d < 1e-6) {
    dir.set(0, -1, 0);
    d = 1e-6;
  }
  dir.multiplyScalar(1 / d);
  const dc = clamp(d, Math.abs(L1 - L2) + 0.03, (L1 + L2) * 0.999);
  const cosA = clamp((L1 * L1 + dc * dc - L2 * L2) / (2 * L1 * dc), -1, 1);
  const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
  const p = pole.clone().addScaledVector(dir, -pole.dot(dir));
  if (p.lengthSq() < 1e-8) p.set(0, -1, 0).addScaledVector(dir, dir.y);
  if (p.lengthSq() < 1e-8) p.set(0, 0, -1);
  p.normalize();
  const u = dir.clone().multiplyScalar(cosA).addScaledVector(p, sinA).normalize(); // upper arm
  const y = u.clone().negate();
  // local +z of the upper arm = from the elbow back toward the shoulder-wrist line (the forearm folds that way)
  const z = p.clone().negate().addScaledVector(u, p.dot(u));
  if (z.lengthSq() < 1e-8) z.copy(dir).addScaledVector(u, -dir.dot(u));
  z.normalize();
  const x = new V3().crossVectors(y, z).normalize();
  z.crossVectors(x, y).normalize();
  const cosI = clamp((L1 * L1 + L2 * L2 - dc * dc) / (2 * L1 * L2), -1, 1);
  return { q: basisQuat(x, y, z), elbow: -(Math.PI - Math.acos(cosI)) };
}

// ---------------------------------------------------------------------------
// Body on the ground
// ---------------------------------------------------------------------------
/** Contact spheres of the body: [name, centre, radius]. */
export function bodySpheres(F, D) {
  const mid = (a, b, t) => a.clone().lerp(b, t);
  return [
    ["pelvis", F.pelvisP, D.pelvisR],
    ["belly", mid(F.pelvisP, F.chestP, 0.6), D.pelvisR],
    ["chest", mid(F.chestP, F.neckP, 0.5), D.chestR],
    ["head", F.headP, D.headR],
    ["elbowL", F.elLP, D.limbR], ["elbowR", F.elRP, D.limbR],
    ["handL", F.haLP, D.handR], ["handR", F.haRP, D.handR],
    ["kneeL", F.knLP, D.limbR], ["kneeR", F.knRP, D.limbR],
    ["ankleL", F.anLP, D.ankleH], ["ankleR", F.anRP, D.ankleH],
  ];
}

/** Clearance of the body over the ground plane y = 0 (figure space): min over the contact spheres of (y - r). */
export function bodyClearance(F, D, only = null) {
  let min = Infinity;
  let who = null;
  for (const [name, c, r] of bodySpheres(F, D)) {
    if (only && !only.includes(name)) continue;
    const v = c.y - r;
    if (v < min) {
      min = v;
      who = name;
    }
  }
  return { min, who };
}
