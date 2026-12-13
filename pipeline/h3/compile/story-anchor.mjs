// Protect the supporting wall as well as its opening. This is a set property,
// independent of which actors are visible to the camera at the cut.
export function storySet(world,ids) {
  const protectedIds=new Set();
  for(const id of ids) {
    const item=world.prefabs.find(p=>p.id===id);
    if (!item) throw new Error("Unknown story anchor "+id);
    protectedIds.add(id);
    if(item.on) protectedIds.add(item.on);
    if(!item.pos || !/door|shutter/.test(item.type)) continue;
    const host=world.prefabs.find(p=>p.type==="wall_box" && p.openings?.length && p.size &&
      [0,2].every(i=>Math.abs(p.pos[i]-item.pos[i])<=p.size[i]/2+.15));
    if(host) protectedIds.add(host.id);
  }
  return [...protectedIds];
}

export function anchorCut(cut,anchors) {
  if(!anchors.length) return cut;
  const keep=[...new Set([...(cut.keep??[]),...anchors])];
  return {...cut,anchors,keep,hide:(cut.hide??[]).filter(id=>!anchors.includes(id))};
}

// Try the other sightline on the same side of the room before the next gate.
// The gate reports a failed alternative instead of silently deleting the set.
export function retryAnchor(shot,id,round) {
  if (!shot?.cut?.anchors?.includes(id)) return false;
  if (shot.frame && !shot.frame.vehicle && !shot.frame.ots) {
    const {axis,two,...frame}=shot.frame;
    shot.frame={...frame,on:two??frame.on,from:[55,85,115][round],size:Math.max(3.4,Number(frame.size)||0)};
    shot.follow="still";
  }
  return true;
}

// For a mixed group split by a doorway, frame the visible side and the
// opening together. A performer behind the wall is still simulated.
export function frameThreshold(shot,door,position) {
  if (!door || !shot.frame?.on || shot.frame.vehicle || shot.emphasis || shot.subjects.length<2) return shot;
  const [x,,z]=door.pos, angle=door.rotY??0;
  const nx=Math.sin(angle), nz=Math.cos(angle);
  const distance=p=>(p[0]-x)*nx+(p[1]-z)*nz;
  const mid=(shot.t0+shot.t1)/2;
  const marks=shot.subjects.map(id=>({id,p:position(id,mid)})).filter(o=>o.p);
  const front=marks.filter(o=>distance(o.p)>.12 &&
    [shot.t0,mid,shot.t1-.01].filter(t=>{
      const p=position(o.id,t);
      return p && distance(p)>.3;
    }).length>=2);
  if(!front.length || front.length===marks.length) return shot;
  const range=Math.max(...front.map(o=>distance(o.p)));
  if (range>6) return shot;
  const focus=Math.max(.64,range*.44), back=Math.max(4.6,range+1.8);
  const point=(depth,lateral,height)=>[x+nx*depth+nz*lateral,height,z+nz*depth-nx*lateral];
  const pos=point(back,-back*.69,2.12),look=point(focus,0,1.14);
  return {t0:shot.t0,t1:shot.t1,intent:shot.intent,subjects:front.map(o=>o.id),
    pos0:pos,pos1:pos,look0:look,look1:look,lens:25,cut:shot.cut};
}
