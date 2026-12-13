import { MathUtils, Quaternion, Vector3 } from "../vendor/three.module.js";

// Blend a hand-carried prop in chest space. The same mesh stays visible
// throughout the transition, including during reverse playback.
export function carriedFrame(joints, weight, frame) {
  const local = joints.chestQ.clone().invert();
  const palm = new Vector3(0.012, -0.071, 0)
    .applyQuaternion(joints.haRQ)
    .add(joints.haRP)
    .sub(joints.chestP)
    .applyQuaternion(local);
  const orientation = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), 0.24);
  const center = palm.sub(new Vector3(0, 0.012, 0.105).applyQuaternion(orientation));
  frame.pos.lerp(center, weight);
  frame.q.slerp(orientation, weight);
}

export function wristBend(q) {
  return 2 * Math.acos(Math.min(1, Math.hypot(q.w, q.y)));
}

// Roll the elbow about the shoulder-to-wrist line. The opposite rotation
// at the wrist preserves both world position and orientation of the hand.
export function easePropWrist(pose, side, dims, weight) {
  const wrist = "wrist" + side,
    shoulder = "sh" + side;
  const palm = pose.q[wrist];
  const strength = weight * MathUtils.smoothstep(wristBend(palm), 0.62, 1.35);
  if (strength <= 0) return;
  const elbow = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), pose.n["el" + side]);
  const fore = new Vector3(0, -1, 0).applyQuaternion(elbow);
  const end = new Vector3(0, -dims.arm1, 0).addScaledVector(fore, dims.arm2);
  if (end.lengthSq() < 1e-8) return;
  const axis = end.normalize();
  const dir = new Vector3(0, -1, 0).applyQuaternion(palm).applyQuaternion(elbow);
  // A bounded gradient avoids pole flips at straight and folded singularities.
  const gradient = axis.dot(fore.cross(dir));
  const roll = new Quaternion().setFromAxisAngle(axis, 0.46 * strength * gradient);
  pose.q[shoulder] = pose.q[shoulder].clone().multiply(roll);
  pose.q[wrist] = elbow.clone().invert().multiply(roll.invert()).multiply(elbow).multiply(palm).normalize();
}
