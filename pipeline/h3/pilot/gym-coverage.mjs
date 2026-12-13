import {anchorCut,storySet} from "../compile/story-anchor.mjs";
import {panEnd} from "../../../channel/h3/engine/steady-pan.js";

// Corridor-side tripods. The near studio wall can go, never the doorway.
// Look marks are in set coordinates, independent of collision correction.
export function gymCoverage(world,duration) {
  const anchors=storySet(world,["gym_doors"]);
  const shots=[];
  function take(t0,lens,pos,look0,subjects,intent="action",end=look0) {
    const last=shots.at(-1);
    if (last) last.t1=t0;
    shots.push({t0,t1:duration,lens,intent,subjects,pos0:pos,pos1:pos,look0,look1:end,
      cut:anchorCut({room:"corridor",keep:["gym_front"]},anchors),city:"keep"});
  }
  const pair=["you","rhona"], group=[...pair,"kit","pruitt"];
  take(0,25,[-1.85,2.24,5.58],[-4.65,1.12,0],group,"geography",[-5.12,1.12,0]);
  take(5.38,32,[-3.24,1.62,2.45],[-6.63,1.26,0],pair,"observe");
  take(11,28,[-2.24,2.08,4.12],[-5.61,1.13,0],pair);
  take(15.38,30,[-3.83,1.59,3.3],[-6.27,1.08,0],pair);
  take(19.72,34,[-2.49,1.67,-.31],[-6.02,1.24,.12],["rhona"],"dialogue");
  take(21.132,28,[-2.75,2.17,2.42],[-6.23,1.16,0],pair);
  take(25.942,25,[-1.54,1.74,4.63],[-4.84,1.09,-.12],["you","kit"],"action",[-5.62,1.09,0]);
  take(29.462,31,[-2.16,1.67,1.46],[-6.31,1.13,0],pair);
  take(32.992,28,[-3.29,2.16,3.85],[-6.15,1.02,0],pair);
  take(37.292,25,[-1.82,2.48,2.79],[-6.42,1.14,0],pair);
  take(42.632,26,[-1.88,1.73,3.36],[-2.17,.99,0],["pruitt"],"travel",[-.67,.99,0]);
  take(44.772,24,[-2.28,2.18,5.47],[-3.83,1.08,0],["pruitt","you"],"travel",[-4.95,1.08,0]);
  take(49.802,22,[-4.75,1.53,-1.47],[-6.69,1.12,0],["you"],"observe");
  for(const shot of shots) shot.look1=panEnd(shot.pos0,shot.look0,shot.look1,shot.t1-shot.t0);
  return {fov:47,shots};
}
