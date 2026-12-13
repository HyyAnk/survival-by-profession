import * as T from "../vendor/three.module.js";
import { evalTrack, worldJoints } from "./motion-track.js";

// Sample the release pose once from the motion track, independent of playback history.
export function prepareDrop(entry, state, previous, track, resolvePose) {
  if (previous?.mode !== "hand" || !track) throw new Error("[LOOT] Drop without a held item "+entry.id);
  const j = worldJoints(track,evalTrack(track,state.t));
  const root = new T.Group(), wrist = new T.Group();
  root.rotation.y = j._yaw;
  wrist.position.copy(j["ha"+previous.hand+"P"]);
  wrist.quaternion.copy(root.quaternion).multiply(j._F["ha"+previous.hand+"Q"]);
  wrist.scale.setScalar(j._dims.scale);
  const fig = {root,["hand"+previous.hand]:wrist};
  const start = resolvePose(entry,previous,{figures:new Map([[previous.actor,fig]])});
  const floor = resolvePose(entry,state,{});
  const height = start.pos.y-floor.pos.y;
  if (height<=0) throw new Error("[LOOT] Drop must land below the hand");
  const duration = Math.sqrt(2*height/9.81);
  return (t,pose) => {
    const u = Math.min(1,Math.max(0,(t-state.t)/duration));
    const after = t-state.t-duration;
    pose.pos.lerpVectors(start.pos,floor.pos,u);
    pose.pos.y = start.pos.y-height*u*u;
    if (after>0 && after<.16) pose.pos.y += 4.905*after*(.16-after);
    pose.quat.slerpQuaternions(start.quat,floor.quat,u);
    return pose;
  };
}
