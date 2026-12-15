import { MathUtils, Quaternion, Vector3 } from "../vendor/three.module.js";
import { solveArm } from "./motion-ik.js";
import { FIST } from "./item-hands.js";

const up = new Vector3(0, 1, 0);
const down = new Vector3(0, -1, 0);
const palm = new Vector3(...FIST.L);
const neutral = new Quaternion().setFromUnitVectors(palm.clone().normalize(), down);

// The kit origin is grip_l. Extend the forearm to the centre of the fist
// so the elbow, wrist and handle meet without bending the wrist sideways.
function reach(fig, grip, weight, pole, rotation) {
  const { shoulderL, elbowL, handL } = fig;
  const arm = solveArm(shoulderL.position, grip, pole,
    -elbowL.position.y, -handL.position.y + palm.length());
  shoulderL.quaternion.slerp(arm.q, weight);
  elbowL.quaternion.slerp(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), arm.elbow), weight);
  // Roll around the forearm, keeping the thumb parallel to the vertical handle.
  const localUp = up.clone().applyQuaternion(rotation)
    .applyQuaternion(shoulderL.quaternion.clone().multiply(elbowL.quaternion).invert());
  const roll = new Quaternion().setFromAxisAngle(up, Math.atan2(localUp.x, localUp.z));
  handL.quaternion.slerp(roll.multiply(neutral), weight);
  handL.updateWorldMatrix(true, false);
}

export function shieldDepth(meta = {}) {
  return (meta.hasBackpack ? 0.307 : 0.235) + (meta.coat ? 0.022 : meta.jacket ? 0.014 : 0);
}

const onBack = s => s?.mode === "stow" && s.mount === "back";
const held = s => s?.mode === "hand" && s.hand === "L";
const atSide = s => s?.stance === "rest" ? 1 : 0;

// Locate the elbow from the actor's real upper arm. The forearm runs along
// the inside face, with its outer surface touching the arm_l pad. Both
// anchors move together, so changing the stride cannot swing the rim.
function shieldFrame(fig, item, k, rest) {
  const chest = fig.upperChest;
  const scale = chest.getWorldScale(new Vector3()).x;
  const seated = 1 - MathUtils.smoothstep(fig.pelvis.position.y, 0.6, 0.76);
  const chestQ = chest.getWorldQuaternion(new Quaternion());
  const level = new Quaternion().setFromUnitVectors(up, up.clone().applyQuaternion(chestQ.clone().invert()));
  const angle = Math.PI * (1 - k);
  // Follow shoulder travel and yaw, but cancel chest pitch and roll on both
  // the upper arm and the panel. A running lean must not lower the elbow.
  const upright = new Quaternion().slerp(level, k);
  // At rest the elbow drops beside the ribs and the forearm points forward.
  // Turn about the elbow so the cuff stays on the sleeve throughout the turn.
  const side = rest * MathUtils.smoothstep(k, 0.53, 1);
  const yaw = MathUtils.lerp(angle + 0.66 * k, Math.PI / 2, side);
  const rotation = upright.clone().multiply(new Quaternion().setFromAxisAngle(up, yaw));
  const pole = new Vector3(0.54, MathUtils.lerp(-0.1, 0.43, seated), 0.84)
    .lerp(new Vector3(0.27, -0.95, -0.08), side).normalize().applyQuaternion(upright);
  const elbow = fig.shoulderL.position.clone().addScaledVector(pole, -fig.elbowL.position.y);
  const cuff = new Vector3(...item.anchor("arm_l").pos);
  cuff.z -= 0.031 + 0.025 * MathUtils.smoothstep(k, 0.5, 0.8) * (1 - MathUtils.smoothstep(k, 0.87, 1));
  const forearm = cuff.normalize().applyQuaternion(rotation);
  const front = elbow.addScaledVector(forearm, fig.handL.position.y - palm.length());
  const mount = item.anchor("mount_back").pos;
  const grip = new Vector3(
    MathUtils.lerp(mount[0] / scale, 0.155, k) + 0.36 * Math.sin(angle),
    MathUtils.lerp(-0.055 - mount[1] / scale, 0.19, k) + 0.105 * Math.sin(angle),
    (k < 0.5 ? shieldDepth(fig.mountMeta) - mount[2] / scale : 0.4) * Math.cos(angle),
  );
  const seat = MathUtils.smoothstep(k, 0.58, 1);
  grip.lerp(front, seat);
  const hint = new Vector3(0.42, -1, -0.12).lerp(pole, seat);
  hint.addScaledVector(new Vector3(0, 0, -1).applyQuaternion(rotation), 0.75 * seat * (1 - seat));
  return { grip, rotation, hint, chestQ };
}

// A cast-only item has no timeline wrapper. Keep its parent contract while
// giving it the same forearm contact as a compiled scene item.
export function fitHeldShield(fig, holder) {
  const { item } = holder.userData;
  if (!fig.upperChest || !fig.elbowL || !fig.shoulderL) return;
  const { grip, rotation, hint, chestQ } = shieldFrame(fig, item, 1, atSide(holder.userData.opts));
  reach(fig, grip, 1, hint, rotation);
  const wrist = fig.handL.getWorldQuaternion(new Quaternion());
  item.group.quaternion.copy(wrist.invert().multiply(chestQ).multiply(rotation));
  item.fitCuff?.(1);
  fig.setHandSide?.("L", "grip");
}

// Parameterise the outside arc from the back to the shoulder, in either
// direction. No remembered frame, including during reverse seeks.
export function placeShield(entry, fig, cur, prev, t) {
  const drawing = held(cur);
  const blending = prev?.actor === cur.actor && cur.blend > 0 && t < cur.t + cur.blend;
  const moving = blending && (drawing ? onBack(prev) : onBack(cur) && held(prev));
  const turning = blending && drawing && held(prev);
  const depth = fig?.mountMeta?.hasBackpack ? 0.12 : 0.195;
  entry.loops(onBack(cur) && !moving ? 1 : 0, depth);
  if (!fig?.upperChest || (!drawing && !moving)) {
    entry.item.fitCuff?.(0);
    return false;
  }
  if (!moving && prev && t < cur.t + cur.blend && !held(prev)) {
    entry.item.fitCuff?.(0);
    return false;
  }
  const u = moving || turning ? (t - cur.t) / cur.blend : 1;
  const progress = moving ? (drawing ? u : 1 - u) : 1;
  const rest = turning
    ? MathUtils.lerp(atSide(prev), atSide(cur), MathUtils.smoothstep(u, 0, 1))
    : atSide(drawing ? cur : prev);
  entry.loops(1 - MathUtils.smoothstep(progress, 0.06, 0.18), depth);
  const weight = MathUtils.smoothstep(progress, 0, 0.22);
  const k = MathUtils.smoothstep(progress, 0.18, 1);
  const { grip, rotation, hint, chestQ } = shieldFrame(fig, entry.item, k, rest);
  reach(fig, grip, weight, hint, rotation);
  entry.item.fitCuff?.(MathUtils.smoothstep(k, 0.97, 1));
  const pos = fig.upperChest.localToWorld(grip);
  const quat = chestQ.multiply(rotation);
  entry.wrapper.position.copy(pos);
  entry.wrapper.quaternion.copy(quat);
  if (weight >= 1) fig.setHandSide?.("L", "grip");
  entry.active = { pos, quat, actor: cur.actor, hand: weight >= 1 ? "L" : null,
    mode: weight >= 1 ? "hand" : "stow", state: cur, blendK: u };
  return true;
}
