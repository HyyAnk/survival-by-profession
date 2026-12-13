// Intersect the actor's forward line with a rotated tabletop, keeping 18 cm
// on each side for the hands. Both script and venue use the same contact strip.
export function tableEdge(seat,yaw,center,rotation,size) {
  const dx=seat[0]-center[0],dz=seat[2]-center[2];
  const c=Math.cos(rotation),s=Math.sin(rotation);
  const a=Math.cos(yaw-rotation),b=Math.sin(yaw-rotation);
  let near=-Infinity,far=Infinity;
  for(const [offset,forward,side,span] of [
    [dx*c-dz*s,b,a,size[0]],
    [dx*s+dz*c,a,-b,size[2]],
  ]) {
    const limit=span/2-.18*Math.abs(side);
    if(limit<0) return null;
    if(Math.abs(forward)<1e-9) {
      if(Math.abs(offset)>limit) return null;
      continue;
    }
    const lo=(-limit-offset)/forward,hi=(limit-offset)/forward;
    near=Math.max(near,Math.min(lo,hi));
    far=Math.min(far,Math.max(lo,hi));
  }
  return Number.isFinite(near) && far-near>=.12 ? near : null;
}
