// A fixed tripod pans along a single eased arc. The endpoints are sampled
// from the blocking, so the same time always gives the same angle on seek.
export function panEnd(pos,start,end,duration) {
  const radius=Math.hypot(...start.map((v,i)=>v-pos[i]));
  const delta=end.map((v,i)=>v-start[i]);
  const length=Math.hypot(...delta);
  if (length<Math.max(.18,radius*.055)) return start;
  // smoothstep peaks at 1.5 times mean speed, acceleration at 6*travel/T^2.
  const limit=Math.min(.26*duration/1.5,.5*duration*duration/6,.65)*radius;
  const scale=Math.min(1,limit/length);
  return start.map((v,i)=>v+delta[i]*scale);
}

export function tripodAim(pos,start,end,duration,k) {
  const stop=panEnd(pos,start,end,duration);
  return start.map((v,i)=>v+(stop[i]-v)*k*k*(3-2*k));
}
