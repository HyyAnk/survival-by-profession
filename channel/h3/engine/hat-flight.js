import { Box3, Quaternion, Vector3 } from "../vendor/three.module.js";

const G = 9.81;
const UP = new Vector3(0,1,0);
const Z = new Vector3(0,0,1);
const clamp = x => Math.max(0,Math.min(1,x));

// Pivot at the volume centre for flight, not the skull origin. Compute support
// from the real mesh so the brim rests on the ground, including a flipped cap.
export function hatBody(model, cue, floor) {
  const center = new Box3().setFromObject(model,true).getCenter(new Vector3());
  const rest = new Quaternion().setFromAxisAngle(UP,cue.yaw);
  if (cue.mode === "fall") rest.multiply(new Quaternion().setFromAxisAngle(Z,Math.PI));
  const point = new Vector3();
  let bottom = Infinity;
  model.traverse(node => {
    if (!node.isMesh) return;
    const attr = node.geometry.attributes.position;
    for (let i=0; i<attr.count; i++) {
      point.fromBufferAttribute(attr,i).applyMatrix4(node.matrixWorld).sub(center).applyQuaternion(rest);
      bottom = Math.min(bottom,point.y);
    }
  });
  if (!Number.isFinite(bottom)) throw Error("Missing hat mesh for "+cue.id);
  const end = new Vector3(cue.land[0],floor-bottom,cue.land[1]);
  function place(position, rotation) {
    model.quaternion.copy(rotation);
    model.position.copy(position).sub(point.copy(center).applyQuaternion(rotation));
  }
  return {center, end, rest, place, settle:() => place(end,rest)};
}

// Closed-form ballistic flight, one damped bounce and a short slide. All samples
// use the exact release transform, including the very first seek after a cut.
export function hatFlight(body, pose, cue) {
  const {center,end,rest,place} = body;
  const start = center.clone().applyQuaternion(pose.q).add(pose.p);
  const height = Math.max(0,start.y-end.y);
  const speed = cue.mode === "fall" ? 1.72 : .18;
  const impact = Math.sqrt(speed*speed+2*G*height);
  const flight = (speed+impact)/G;
  const rebound = impact * (cue.key === "chefHat" || cue.key === "beanie" ? .055 : .14);
  const bounce = 2*rebound/G;
  const stop = flight + bounce + .16;
  const v = new Vector3(), q = new Quaternion(), roll = new Quaternion();
  return dt => {
    if (dt >= stop) return body.settle();
    const u = clamp(dt/flight), after = Math.max(0,dt-flight);
    const slide = clamp(after/(bounce+.16));
    // A tumbling cap loses horizontal speed quickly. Clear the head before it turns over.
    const travel = cue.mode === "fall" ? u*(1.7-.7*u) : u;
    v.lerpVectors(start,end,.91*travel+.09*(1-(1-slide)**2));
    v.y = dt < flight ? start.y+speed*dt-G*dt*dt/2
      : end.y+Math.max(0,rebound*after-G*after*after/2);
    q.slerpQuaternions(pose.q,rest,clamp(u/.91));
    const tilt = Math.sin(Math.PI*clamp(u/.88)) * (cue.side === "L" ? -.54 : .54);
    q.multiply(roll.setFromAxisAngle(Z,tilt));
    place(v,q);
  };
}
