import "../../../channel/h3/engine/clips/index.js";
import { compileTrack, evalTrack, worldJoints } from "../../../channel/h3/engine/motion-track.js";
import { dimsForRig } from "../../../channel/h3/engine/motion-ik.js";
export function fixture(clip,support,{height=1,duration=4,yaw=0,surfaceAt,...spec}={}) {
  const track = compileTrack({start:{pos:[0,0],yaw},segs:[{t0:0,clip,support}],...spec},
    {dims:dimsForRig("d",{height}),duration,surfaceAt});
  return t => {
    const result = evalTrack(track,t);
    return {...result,j:worldJoints(track,result),D:track.dims};
  };
}
