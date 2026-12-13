import { Euler, Quaternion, Vector3 } from "../vendor/three.module.js";
import { dimsForRig } from "./motion-ik.js";
import { fitAnkle } from "./foot-contact.js";

// Rig D has shorter thighs than the original crowd skeleton. Resolve the lower
// of the two soles after blending so the support foot stays on the contact plane.
const D = dimsForRig("d");
const axis = new Vector3(1, 0, 0);
const offset = new Vector3(), pelvis = new Quaternion(), joint = new Quaternion();
const local = new Quaternion(), euler = new Euler();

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
