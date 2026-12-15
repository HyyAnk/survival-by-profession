import { Euler, Quaternion, Vector3 } from "../vendor/three.module.js";
import { fkPose, solveArm } from "./motion-ik.js";
import { presentAt } from "./actor-presence.js";

// The support of Rig D's claw.glb along the leaf normal at this wrist angle.
// Leave a millimetre of clearance. The contact test samples the mesh itself.
const pitch = -2.12, tip = .175;
const strokes = [
  { at:1.01, duration:.42, drop:.13 },
  { at:1.57, duration:.34, drop:.08 },
];
const ease = u => {
  const k = Math.max(0,Math.min(1,u));
  return k*k*(3-2*k);
};

export function canScratch(track,scene,cast) {
  const { id, spec } = track;
  if (spec.scratch === false || spec.search === false || spec.items?.length ||
      track.weapon || cast?.items?.length || cast?.hands || track.segs.at(-1).hands) return false;
  const assigned = entry => entry?.actor === id || entry?.by?.actor === id || entry?.from === id || entry?.to === id;
  if (scene.ik?.some(assigned) || scene.rehearsal?.some(assigned) || scene.itemKeys?.some(assigned)) return false;
  return !scene.items?.some(item => assigned(item) || (Array.isArray(item?.attach) && item.attach.some(assigned)));
}

export function planScratch(cue, gate, scale, heading) {
  const d = gate.door, face = d.surface;
  if (!face || face.until < cue.start + .95 || d.halfW < .38*scale ||
      face.bottom > 1.02*scale || face.bottom + face.height < 1.45*scale) return;
  const dx = d.cx-gate.point[0], dz = d.cz-gate.point[1];
  const distance = Math.hypot(dx,dz);
  if (distance > .84*scale || distance < .62*scale) return;
  const nx = dx/distance, nz = dz/distance;
  if (nx*Math.sin(heading)+nz*Math.cos(heading) < .45) return;
  const sign = Math.abs(cue.doorYaw) < .01 ? cue.side : Math.sign(cue.doorYaw);
  const offset = sign*.15*scale, setback = face.halfDepth + tip*scale;
  cue.scratch = { door:d.id, side:sign > 0 ? "L" : "R", yaw:Math.atan2(nx,nz),
    x:d.cx - nx*setback + nz*offset, z:d.cz - nz*setback - nx*offset,
    release:Math.min(cue.start + 2.06,face.until) };
}

export function checkScratchOptions({scratchRadius:radius,hearScratches} = {}) {
  if (radius !== undefined && (!Number.isFinite(radius) || radius < 0))
    throw new Error("motion.scratchRadius must be a non-negative distance in metres");
  if (hearScratches !== undefined && typeof hearScratches !== "boolean")
    throw new Error("motion.hearScratches must be a boolean");
}

// Sample the compiled reach, once per stroke. Mixing and the optional hearing
// stimulus share the same times and surface point, independent of camera cuts.
export function scratchContacts(track,evaluate) {
  const contacts = [], scale = track.dims.scale;
  for (const cue of track.searches) {
    const mark = cue.scratch;
    if (!mark) continue;
    const release = Math.min(mark.release,cue.cut ?? Infinity,track.duration,track.presence.hideAt ?? Infinity);
    for (const stroke of strokes) {
      const t = cue.start + stroke.at, end = Math.min(t+stroke.duration,release);
      if (end-t < .08 || !presentAt(track.presence,t)) continue;
      const reach = evaluate(track,(t+end)/2).reaching["hand"+mark.side];
      if (!reach || reach.w < .999 || reach.gap > .003) continue;
      const point = [mark.x + Math.sin(mark.yaw)*tip*scale,reach.target.y,
        mark.z + Math.cos(mark.yaw)*tip*scale];
      contacts.push({t,end,point,door:mark.door});
    }
  }
  return contacts;
}

// Both arms reach ahead on the last chase stride. Bend the elbow before the
// extended claw can clip the closed leaf, preserving the clip's wrist angle.
function brakeHands(mark,root,pose,F,D,toFigure) {
  const angle = mark.yaw-root.yaw;
  const normal = new Vector3(Math.sin(angle),0,Math.cos(angle));
  const limit = toFigure(root,D,new Vector3(mark.x,0,mark.z)).dot(normal) + tip - .20;
  let changed = false;
  for (const s of ["L","R"]) {
    const wrist = F["ha"+s+"P"], excess = wrist.dot(normal)-limit;
    if (excess <= 0) continue;
    const sh = F["sh"+s+"P"], goal = wrist.clone().addScaledVector(normal,-excess);
    const arm = solveArm(sh,goal,F["el"+s+"P"].clone().sub(sh),D.arm1,D.arm2);
    pose.q["sh"+s] = F.chestQ.clone().invert().multiply(arm.q);
    pose.n["el"+s] = arm.elbow;
    changed = true;
  }
  return changed ? fkPose(pose,D) : F;
}

// Blend the arm in figure space, pin the claw in world space during the drag.
// The listening pose still owns the spine, neck, planted shoes and expression.
export function scratchDoor(track, t, root, pose, F, reaching, toFigure, toWorld) {
  const cue = track.searches?.findLast(c => c.scratch && c.start <= t+.55);
  const mark = cue?.scratch;
  if (!mark) return F;
  if (t <= cue.start+.26) return t < (cue.cut ?? Infinity)
    ? brakeHands(mark,root,pose,F,track.dims,toFigure) : F;
  const age = t-cue.start, release = Math.min(mark.release,cue.cut ?? Infinity);
  const w = ease((Math.min(t,release)-cue.start-.26)/.61) * (1-ease((t-release)/.32));
  if (!w) return F;
  const s = mark.side, D = track.dims;
  let drag = 0;
  for (const stroke of strokes) drag += stroke.drop*ease((age-stroke.at)/stroke.duration);
  const target = new Vector3(mark.x,(1.30-drag)*D.scale,mark.z);
  const goal = F["ha"+s+"P"].clone().lerp(toFigure(root,D,target),w);
  const sh = F["sh"+s+"P"];
  const pole = F["el"+s+"P"].clone().sub(sh).lerp(new Vector3(s === "L" ? .12 : -.12,-.28,0),w);
  const arm = solveArm(sh,goal,pole,D.arm1,D.arm2);
  pose.q["sh"+s] = F.chestQ.clone().invert().multiply(arm.q);
  pose.n["el"+s] = arm.elbow;
  const hand = new Quaternion().setFromEuler(new Euler(pitch,mark.yaw-root.yaw,0,"YXZ"));
  const fore = arm.q.clone().multiply(new Quaternion().setFromEuler(new Euler(arm.elbow,0,0)));
  pose.q["wrist"+s] = fore.invert().multiply(F["ha"+s+"Q"].clone().slerp(hand,w));
  const result = fkPose(pose,D);
  reaching["hand"+s] = { w, target, fixedGrip:true,
    gap:toWorld(root,D,result["ha"+s+"P"]).distanceTo(target) };
  return result;
}
