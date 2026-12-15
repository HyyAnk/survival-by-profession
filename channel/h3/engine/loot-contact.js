import * as THREE from "../vendor/three.module.js";
import { pocketPoint } from "./loot-pockets.js";
import { solveArmIK } from "./rig.js";
import { FIST, itemGrip } from "./item-hands.js";

const smooth = u => u*u*(3-2*u);

// Recompute the target from the moving drawer or bag every sample, including backward seeks.
export function fitLootContacts(events, t, ctx, poseAt, anchor) {
  for (const ev of events) {
    const dt = t - ev.t;
    if (dt < -.34 || dt > .24) continue;
    const fig = ctx.figures.get(ev.actor);
    if (!fig?.root.visible) continue;
    const slot = ev.act === "stow" ? ev.to : ev.from;
    if (!slot) continue;
    const entry = ctx.itemsById.get(slot.item ?? ev.item);
    if (!entry) continue;
    const pose = slot.pocket ? {pos:pocketPoint(fig,slot.pocket)} : poseAt(entry, slot);
    if (!pose) continue;
    const pos = new THREE.Vector3();
    const key = slot.item ? "mouth" : ev.grip ?? "grip_r";
    if (slot.pocket) pos.copy(pose.pos);
    else {
      anchor(entry.item, key, pos);
      pos.applyQuaternion(pose.quat).add(pose.pos);
    }
    if (slot.item) pos.y -= .035;
    const side = ev.hand ?? "R", left = side === "L";
    const hand = left ? fig.handL : fig.handR;
    const pole = fig.upperChest.localToWorld(new THREE.Vector3(left ? .7 : -.7,-.7,-.38));
    const weight = 1-smooth(Math.abs(dt)/(dt < 0 ? .34 : .24));
    const grip = itemGrip(fig,side,ctx.itemsById.get(ev.item)?.item,ev);
    const fist = new THREE.Vector3(...(grip?.pos ?? FIST[side]));
    const wrist = hand.getWorldPosition(new THREE.Vector3());
    const offset = hand.localToWorld(fist).sub(wrist);
    const wanted = wrist.lerp(pos.sub(offset),weight);
    const rotation = hand.getWorldQuaternion(new THREE.Quaternion());
    solveArmIK(fig, side, wanted, pole, 1, 0);
    hand.quaternion.copy(hand.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(rotation));
    fig.root.updateMatrixWorld(true);
  }
}
