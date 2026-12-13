import { Quaternion, Vector3, MathUtils } from "../vendor/three.module.js";

// Ankle-local metres, measured from the bevelled shoe.glb (build_assets.py).
export const SHOE = Object.freeze({ ankleH: 0.034, footFwd: 0.179, footBack: 0.076 });
const X = new Vector3(1, 0, 0), Z = new Vector3(0, 0, 1);
const UP = new Vector3(0, 1, 0);
const rim = Array.from({ length: 15 }, (_, i) => {
  const a = Math.PI * (i / 14 - 0.5);
  return [(0.057 + 0.006 * Math.sin(a)) * Math.cos(a), (1 + Math.sin(a)) / 2];
});

// The plane normal has y=1, so this support distance is a vertical lift.
// Sample both edges, including the heel and toe, without allocating a mesh.
export function soleHeight(D, foot, normal = UP) {
  const n = normal.clone().applyQuaternion(foot.clone().invert());
  const side = Math.abs(n.x);
  let edge = -Infinity;
  for (const [x, u] of rim) {
    edge = Math.max(edge, side * x - n.z * (u * (D.footFwd + D.footBack) - D.footBack));
  }
  return edge + (n.y >= 0 ? D.ankleH : 0.01) * n.y;
}

export function footRotation(shin, angle, roll = 0) {
  const foot = shin.clone().multiply(new Quaternion().setFromAxisAngle(X, angle));
  if (roll) foot.multiply(new Quaternion().setFromAxisAngle(Z, roll));
  return foot;
}

// A loaded ankle accepts less flexion. Ease out of lateral correction when
// the sole turns vertical (kneeling, rolling over) or leaves the surface.
export function fitAnkle(D, shin, pitchAngle, load, normal = UP) {
  const angle = MathUtils.clamp(pitchAngle, -1.15 + 0.3 * load, 1.25 - 0.2 * load);
  const foot = footRotation(shin, angle);
  const n = normal.clone().applyQuaternion(foot.clone().invert());
  const roll = MathUtils.clamp(Math.atan2(-n.x, n.y), -0.25, 0.25)
    * MathUtils.smoothstep(n.y, 0.32, 0.94) * load;
  foot.multiply(new Quaternion().setFromAxisAngle(Z, roll));
  return { angle, roll, height: soleHeight(D, foot, normal) };
}
