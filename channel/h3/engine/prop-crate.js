import { Quaternion, Vector3 } from "../vendor/three.module.js";
import { solveArmIK } from "./rig.js";

// The crate's lift points sit on its side walls. Both arms follow the
// actual width of the model instead of inheriting a fixed box size.
export function fitCrateHands(fig, item, weight) {
  const frame = item.group.getWorldQuaternion(new Quaternion());
  for (const side of ["R", "L"]) {
    const sign = side === "R" ? -1 : 1;
    const lift = item.anchorNodes[side === "R" ? "lift_l" : "lift_r"];
    if (!lift) continue;
    const joint = fig["hand" + side];
    const target = lift.getWorldPosition(new Vector3());
    const scale = joint.getWorldScale(new Vector3()).y;
    const offset = new Vector3(sign * 0.012, 0, -0.071).multiplyScalar(scale).applyQuaternion(frame);
    const pole = fig.upperChest.localToWorld(new Vector3(sign * 0.92, 0.01, -0.08));
    solveArmIK(fig, side, target.add(offset), pole, weight, 0);
    const fore = fig["elbow" + side].getWorldQuaternion(new Quaternion());
    const orient = fore
      .invert()
      .multiply(frame)
      .multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -Math.PI / 2));
    joint.quaternion.slerp(orient, weight);
    if (weight >= 0.45) fig.setHandSide(side, "flat");
  }
}
