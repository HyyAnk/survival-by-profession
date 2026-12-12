import { Vector3 as V, Quaternion, Matrix4 } from "../vendor/three.module.js";
import { solveArm } from "./motion-ik.js";
import { bodyShells, capsulePush, boxPush } from "./contact-shells.js";

const X = new V(1,0,0), Y = new V(0,1,0);
const open = [[0,.035],[.055,.047],[.105,.042],[.148,.029]];
const closed = [[0,.035],[.052,.052],[.088,.041]];
const claw = [[0,.04],[.056,.052],[.112,.055],[.15,.044]];

// Local -Y runs along the fingers. Lay a flat hand along the shirt instead
// of pointing the fingertips into it. The right hand is mirrored in rig3.
function palmFrame(normal, side) {
  const x = normal.clone().multiplyScalar(side === "L" ? 1 : -1);
  const y = new V(0,-1,0).addScaledVector(x,x.y);
  if (y.lengthSq()<.02) y.set(0,0,1).addScaledVector(x,-x.z);
  const z = new V().crossVectors(x,y).normalize();
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x,y.crossVectors(z,x),z));
}

function pushHand(wrist, offsets, from, bodies, boxes) {
  let moved=false;
  for (const [offset,radius] of offsets) {
    const p=wrist.clone().add(offset);
    for (const {shells,allowance} of bodies) for (const shell of shells) {
      const push=capsulePush(p,radius,shell,from,allowance);
      if (!push) continue;
      p.add(push);
      wrist.add(push);
      moved=true;
    }
    for (const box of boxes) {
      const push=boxPush(p,radius,box,from);
      if (!push || push.lengthSq()<1e-12) continue;
      p.add(push);
      wrist.add(push);
      moved=true;
    }
  }
  return moved;
}

export function clearHands(track, root, pose, F, nearby, reaching, hands, {boxes, recheck=false}) {
  const D=track.dims, scale=D.scale;
  const bodies=nearby.filter(b=>b.joints).map(b=>({ shells:bodyShells(b.joints), allowance:b.allowance }));
  if (!bodies.length && !boxes.length) return;
  const yaw=new Quaternion().setFromAxisAngle(Y,root.yaw), inv=yaw.clone().invert();
  const origin=new V(root.x,root.y || 0,root.z);
  const world=p=>p.clone().multiplyScalar(scale).applyQuaternion(yaw).add(origin);
  for (const side of ["L","R"]) {
    const reach=reaching["hand"+side];
    if (reach?.fixedGrip || (reach?.floor && reach.w>.99)) continue;
    const sh=F["sh"+side+"P"], shoulder=world(sh), wrist=world(F["ha"+side+"P"]);
    const shape=typeof hands==="string" ? hands : hands?.[side];
    const q=yaw.clone().multiply(F["ha"+side+"Q"]);
    const align=!recheck && reach?.body && shape==="flat";
    if (align) {
      const n=shoulder.clone().sub(reach.target);
      if (n.lengthSq()>.001) q.slerp(palmFrame(n.normalize(),side),reach.w);
    }
    const samples=track.zombie ? claw : /^(fist|grip|grab)$/.test(shape || "fist") ? closed : open;
    const offsets=samples.map(([d,r])=>[new V(0,-d*scale,0).applyQuaternion(q),r*scale]);
    const pole=F["el"+side+"P"].clone().sub(sh);
    const maxLen=(D.arm1+D.arm2)*.999*scale;
    let changed=false;
    for (let pass=0;pass<(recheck ? 12 : 5);pass++) {
      if (!pushHand(wrist,offsets,shoulder,bodies,boxes)) break;
      changed=true;
      wrist.y=Math.max(wrist.y,origin.y+D.handR*scale);
      wrist.sub(shoulder).clampLength(0,maxLen).add(shoulder);
    }
    if (!changed && !align) continue;
    const goal=wrist.sub(origin).applyQuaternion(inv).divideScalar(scale);
    const sol=solveArm(sh,goal,pole,D.arm1,D.arm2);
    pose.q["sh"+side]=F.chestQ.clone().invert().multiply(sol.q);
    pose.n["el"+side]=sol.elbow;
    const fore=sol.q.clone().multiply(new Quaternion().setFromAxisAngle(X,sol.elbow));
    pose.q["wrist"+side]=fore.invert().multiply(inv).multiply(q);
  }
}
