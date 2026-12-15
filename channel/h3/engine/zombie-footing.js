import { Euler, Quaternion, Vector3 } from "../vendor/three.module.js";
import { dimsForRig, solveLeg } from "./motion-ik.js";
import { fitAnkle } from "./foot-contact.js";

// Rig D has shorter thighs than the original crowd skeleton. Resolve the lower
// of the two soles after blending so the support foot stays on the contact plane.
const D = dimsForRig("d");
const axis = new Vector3(1, 0, 0);
const offset = new Vector3(), pelvis = new Quaternion(), joint = new Quaternion();
const local = new Quaternion(), euler = new Euler();

// Work from the blended stance, so a shuffling member can finish braking.
// Counter-rotate the support ankle in figure space while the pelvis turns.
const up = new Vector3(0, 1, 0);
export function pivotCrowdFeet(pose, feet) {
  pelvis.setFromEuler(euler.set(...pose.pelvisRot));
  for (const side of ["L", "R"]) {
    const { offset: angle, lift } = feet[side];
    const hip = new Vector3(side === "L" ? D.hipX : -D.hipX, 0, 0).applyQuaternion(pelvis);
    joint.copy(pelvis).multiply(local.setFromEuler(euler.set(...pose["hip" + side])));
    const pole = new Vector3(0, 0, 1).applyQuaternion(joint).applyAxisAngle(up, angle);
    const ankle = new Vector3(0, -D.legLen, 0).applyQuaternion(joint).add(hip);
    joint.multiply(local.setFromAxisAngle(axis, pose["knee" + side]));
    ankle.add(offset.set(0, -D.legLen, 0).applyQuaternion(joint)).applyAxisAngle(up, angle);
    ankle.y += .061 * lift;
    const leg = solveLeg(hip, ankle, pole, D.legLen);
    const q = local.copy(pelvis).invert().multiply(leg.q);
    euler.setFromQuaternion(q);
    pose["hip" + side] = [euler.x, euler.y, euler.z];
    pose["knee" + side] = leg.knee;
  }
  return pose;
}

function sole(pose, side, sign) {
  const hip = pose["hip" + side];
  const y = offset.set(D.hipX * sign, 0, 0).applyQuaternion(pelvis).y;
  joint.copy(pelvis).multiply(local.setFromEuler(euler.set(...hip)));
  const thigh = offset.set(0, -D.legLen, 0).applyQuaternion(joint).y;
  joint.multiply(local.setFromAxisAngle(axis, pose["knee" + side]));
  const shin = offset.set(0, -D.legLen, 0).applyQuaternion(joint).y;
  const up = offset.set(0, 1, 0).applyQuaternion(joint).y;
  const forward = offset.set(0, 0, 1).applyQuaternion(joint).y;
  const fit = fitAnkle(D, joint, Math.atan2(forward, up), 1);
  pose["ankle" + side] = fit.angle;
  pose["ankleRoll" + side] = fit.roll;
  return y + thigh + shin - fit.height;
}

export function plantCrowdFeet(pose) {
  pelvis.setFromEuler(euler.set(...pose.pelvisRot));
  pose.pelvisY = -D.s0 - Math.min(sole(pose, "L", 1), sole(pose, "R", -1));
  return pose;
}

export { plantCrowdFeet as plantZombieFeet };
