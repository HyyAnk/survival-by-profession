import { MathUtils, Quaternion, Vector3 } from "../vendor/three.module.js";

// A skin-only shoulder girdle. Measure from the bind direction so lifting
// through vertical cannot switch the halfway rotation to the opposite side.
// Rolling the humerus in its socket must not twist the collar with it.
export function shoulderGirdle(bindAngle) {
  const arm = new Vector3();
  const outward = new Vector3(Math.sin(bindAngle), -Math.cos(bindAngle), 0);
  const identity = new Quaternion();
  return (q, rotation, position) => {
    arm.set(0, -1, 0).applyQuaternion(q);
    // Fade the swing axis only at the antipode, beyond vertical.
    const lift = MathUtils.smoothstep(arm.y, -0.65, 0.96);
    const follow = (0.5 - 0.14 * lift) * MathUtils.smoothstep(outward.dot(arm), -1, -0.77);
    rotation.setFromUnitVectors(outward, arm).slerp(identity, 1 - follow);
    // No translation at rest or bind. Only the skin travels up and
    // forward, leaving the real chain and solved hand contacts untouched.
    position.y += 0.07 * lift * lift;
    position.z += 0.018 * arm.z;
  };
}

// The forearm points down local Y. Extract the bend independently of the
// palm's axial twist, including when the hand turns through 180 degrees.
function wristSwing(q, out) {
  const length = Math.hypot(q.y, q.w);
  if (length < 1e-8) return out.copy(q);
  return out.set((q.x * q.w + q.z * q.y) / length, 0,
    (q.z * q.w - q.x * q.y) / length, length).normalize();
}

export function cuffRotation(q, out) {
  wristSwing(q, out);
  // Grip solvers can turn the palm completely back. Reduce the cuff's
  // influence at that singularity so it cannot jump to the opposite side.
  const bend = Math.acos(MathUtils.clamp(out.w, 0, 1));
  const half = Math.min(bend, 0.75) * 0.5 * MathUtils.smoothstep(out.w, 0, 0.28);
  const k = Math.sin(half) / (Math.sin(bend) || 1);
  return out.set(out.x * k, 0, out.z * k, Math.cos(half));
}

// Only constrain free hands. A planted hand, fixed grip or carried object
// must retain the exact orientation from the contact solver.
export function relaxWrists(pose, hands, reaching, zombie) {
  const limit = zombie ? 1.42 : 1.22;
  for (const side of ["L", "R"]) {
    const shape = typeof hands === "string" ? hands : hands?.[side];
    if (reaching["hand" + side] || ["grip", "grab", "trigger"].includes(shape)) continue;
    const key = "wrist" + side, q = pose.q[key];
    const bend = 2 * Math.acos(Math.min(1, Math.hypot(q.w, q.y)));
    const start = limit - 0.18;
    if (bend <= start) continue;
    const bounded = start + 0.18 * Math.tanh((bend - start) / 0.18);
    const swing = wristSwing(q, new Quaternion());
    const twist = swing.clone().invert().multiply(q);
    pose.q[key] = new Quaternion().slerp(swing, bounded / bend).multiply(twist);
  }
}
