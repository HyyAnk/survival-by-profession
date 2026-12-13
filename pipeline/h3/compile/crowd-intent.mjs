// A spoken recap counts everyone already seen at the opening.
export function arrivalQuota(requested,total,arrived,text) {
  if (!requested || !total?.summary || requested!==total.n || /\b(more|another|next)\b/i.test(text))
    return requested;
  return Math.max(0,requested-arrived);
}

// Keep a stopped background performer from grabbing empty air after the
// intended partner leaves. Only extend a free tail, never an authored contact.
export function resumeSearch({motion,charge,until,people,position,clear}) {
  if (motion.segs.at(-1)!==charge.lunge || charge.lunge?.clip!=="z_grapple") return;
  let p=charge.to, target=charge.target, state="contact";
  for(let t=charge.arrive+.5;t<until-.4;t+=.5) {
    const options=people.map(id=>({id,at:position(id,t)})).filter(o=>o.at)
      .map(o=>({...o,d:Math.hypot(o.at[0]-p[0],o.at[1]-p[1])})).sort((a,b)=>a.d-b.d);
    const next=options.find(o=>o.d<.95 && clear(p,o.at)) ?? options.find(o=>o.d>=.95 && clear(p,o.at));
    const kind=!next?"search":next.d<.95?"contact":"approach";
    if (kind===state && (kind==="search" || (kind==="contact" && next.id===target))) continue;
    state=kind;
    const t0=+t.toFixed(3);
    if(!next) { motion.segs.push({t0,clip:"z_idle",fade:.24}); continue; }
    target=next.id;
    const dx=next.at[0]-p[0], dz=next.at[1]-p[1], yaw=Math.atan2(dx,dz);
    if(kind==="contact") motion.segs.push({t0,clip:"z_grapple",yaw,fade:.2});
    else {
      const k=Math.min(.85,next.d-.77)/next.d;
      p=[p[0]+dx*k,p[1]+dz*k];
      motion.segs.push({t0,clip:"z_chase",to:p,arrive:Math.min(until,t0+.5),fade:.18});
    }
  }
  return p;
}

// Keep lanes inside the jambs. Queue overflow along the approach normal
// instead of continuing the lateral fan into the adjoining wall.
export function doorLane(door,from,k,n) {
  const [x,,z]=door.pos, a=door.rotY??0, nx=Math.sin(a), nz=Math.cos(a);
  const side=Math.sign((from[0]-x)*nx+(from[1]-z)*nz)||-1;
  const lanes=Math.max(1,Math.floor(((door.width??2.4)-.4)/.6));
  const row=Math.floor(k/lanes), width=Math.min(lanes,n-row*lanes);
  const lateral=(k%lanes-(width-1)/2)*.58, depth=side*(.32+row*.57);
  return [x+nx*depth+nz*lateral,z+nz*depth-nx*lateral].map(v=>+v.toFixed(3));
}
