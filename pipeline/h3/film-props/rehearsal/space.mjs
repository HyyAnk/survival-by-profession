// Horizontal clearance of the authored route against solid, axis-aligned set pieces.
// Unknown geometry, extras and vehicles still need a moving-camera review.
const distance = (a,b) => Math.hypot(a[0]-b[0], a[1]-b[1]);
const round = n => +n.toFixed(3);

export function routeCheck(world,from,to,seconds,radius=0.24) {
  if (![...from,...to,seconds,radius].every(Number.isFinite) || from.length!==2 || to.length!==2 || seconds<=0 || radius<=0)
    throw new Error("Invalid rehearsal path");
  const length=distance(from,to), steps=Math.max(1,Math.ceil(length/0.08));
  const solids=(world.prefabs??[]).flatMap(p=>(p.parts??[]).filter(q=>
    q.k==="box" && q.s && q.p && !q.rot && !q.yaw && q.p[1]+q.s[1]/2>0.25 && q.p[1]-q.s[1]/2<1.8
  ).map(q=>({...q,id:q.id??p.id})));
  const rooms=Object.values(world.rooms??{}).map(r=>r.box).filter(Boolean);
  const blockers=new Set();
  for(let i=0;i<=steps;i++) {
    const x=from[0]+(to[0]-from[0])*i/steps, z=from[1]+(to[1]-from[1])*i/steps;
    if(!rooms.some(([lo,hi])=>x>=lo[0]+radius && x<=hi[0]-radius && z>=lo[2]+radius && z<=hi[2]-radius))
      blockers.add("room-boundary");
    for(const {p,s,id} of solids) {
      const dx=Math.max(0,Math.abs(x-p[0])-s[0]/2), dz=Math.max(0,Math.abs(z-p[2])-s[2]/2);
      if(Math.hypot(dx,dz)<radius) blockers.add(id);
    }
  }
  return {from,to,length:round(length),speed:round(length/seconds),blockers:[...blockers],samples:steps+1};
}

export function checkPaths(scene,world) {
  const routes=[];
  for(const [actor,spec] of Object.entries(scene.actors)) {
    let from=spec.motion?.start?.pos;
    if(!from) continue;
    for(const seg of spec.motion.segs??[]) {
      if(!Array.isArray(seg.to)) continue;
      if(["walk","run"].includes(seg.clip) && seg.arrive>seg.t0)
        routes.push({actor,t:seg.t0,...routeCheck(world,from,seg.to,seg.arrive-seg.t0)});
      from=seg.to;
    }
  }
  return routes;
}

// Keep authored framing intact outside the shot containing the timed cue.
export function frame(scene,t,subjects,pos,look,fov=37) {
  const shots=scene.camera.shots;
  const i=shots.findIndex(s=>t>=s.t0 && t<s.t1);
  if(i<0 || shots[i].locked || subjects.some(id=>!scene.actors[id])) throw new Error("Missing or locked rehearsal shot at "+t);
  const {t0,t1,cut}=shots[i];
  shots[i]={t0,t1,cut,subjects,pos0:pos,pos1:pos,look0:look,look1:look,fov,locked:true};
}

export function handoff(scene,prop,from,to,mark) {
  const ref=scene.compiled.filmProps.find(b=>b.prop===prop);
  const transfer=ref?.transfers.find(r=>r.from===from && r.to===to);
  const item=scene.items.find(i=>i.name===prop);
  const index=item?.attach?.findIndex((a,i,all)=>i>0 && all[i-1].actor===from && a.actor===to);
  if(!transfer || !(index>0) || !(transfer.cue>item.attach[index-1].t && transfer.cue<(item.attach[index+1]?.t??scene.duration)))
    throw new Error("No valid transfer for "+prop);
  const d=distance(mark,scene.actors[to].motion.start.pos);
  if(!(d>=0.55 && d<=1.05)) throw new Error("Unreachable transfer for "+prop);
  const t=transfer.cue;
  Object.assign(item.attach[index],{t,blend:0.16});
  Object.assign(transfer,{beforeMetres:transfer.metres,metres:round(d),t,rehearsal:"reach"});
  return {kind:"pass",prop,from,to,t,t0:t-0.78,t1:t+0.88,side:"L",mount:item.attach[index].mount};
}
