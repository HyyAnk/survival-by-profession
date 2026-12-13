import { Quaternion, Vector3 } from "../vendor/three.module.js";
import { terrainRel } from "./motion-terrain.js";

// Samples are in actor space. Tilt the whole skeleton about its pelvis,
// then lift by the greatest positive residual of the local plane.
export function groundPlane(track,root,s) {
  const scale=track.dims.scale;
  const c=Math.cos(root.yaw),sn=Math.sin(root.yaw);
  const sample=(x,z)=>terrainRel(track,root,root.x+scale*(x*c+z*sn),root.z+scale*(z*c-x*sn));
  const auto=track.terrain && !s.at && s.slope==null;
  const [dx,dz]=s.slope??(auto?[(sample(.36,0)-sample(-.36,0))/.72,(sample(0,.9)-sample(0,-.9))/1.8]:[0,0]);
  if (Math.hypot(dx,dz)>.42) throw Error("Support too steep for rest");
  let high=auto?sample(0,0):0,low=high;
  if(auto) for(const x of [-.36,0,.36]) for(const z of [-.9,-.45,0,.45,.9]) {
    const difference=sample(x,z)-dx*x-dz*z;
    high=Math.max(high,difference);
    low=Math.min(low,difference);
  }
  if ((high-low)*scale>.045) throw Error("Uneven support, move the resting actor");
  return {normal:new Vector3(-dx,1,-dz),high};
}

export function alignPlane(P,normal) {
  const tilt=new Quaternion().setFromUnitVectors(new Vector3(0,1,0),normal.clone().normalize());
  P.q.pelvisRot.premultiply(tilt);
}
