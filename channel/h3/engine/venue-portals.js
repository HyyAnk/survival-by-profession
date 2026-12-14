import { fraction, initialDoor, isDoor } from "./venue-route.js";

// Keep the portal in the wall's own frame. Local horizontal +X maps to world -Z on side walls.
export function apertures(world) {
  return world.prefabs.flatMap((wall,i)=>{
    if(wall.type!=="wall_box" || !wall.openings) return [];
    const n=wall.size[0]>=wall.size[2]?2:0, a=2-n;
    return wall.openings.map(o=>{
      const center=wall.pos[a]+(a?-1:1)*o.x, y=wall.pos[1]-wall.size[1]/2+o.y;
      const portal={i,n,a,plane:wall.pos[n],u0:center-o.w/2,u1:center+o.w/2,v0:y,v1:y+o.h,T:0};
      const object=world.prefabs.find(p=>(isDoor(p)||p.type==="window_frame") &&
        Math.abs(p.pos[n]-portal.plane)<.18 && Math.abs(p.pos[a]-center)<.06 &&
        (p.type==="window_frame" ? o.y>.3 : o.y<.3));
      return {portal,object,center};
    });
  });
}

export function visiblePortals(world,events,holes) {
  for(const {portal:p,object,center} of apertures(world)){
    if(!object) continue;
    const key=object.id, track=events.filter(e=>e.target===key);
    const visible=object.type==="window_frame"?()=>object.clear===true:(t,u)=>{
      const gap=fraction(track,t,initialDoor(object));
      return gap>.78 && Math.abs(u-center)<(p.u1-p.u0)*.45*gap;
    };
    holes.set(p.i,[...(holes.get(p.i)||[]),{...p,visible}]);
  }
}

export function checkPortals(world,layout,anchor) {
  const links=apertures(world), errors=[];
  for(const d of layout.doors || []){
    if(!["double","hinged","roller","wood","glass"].includes(d.kind)) continue;
    const entry=links.find(l=>l.object?.id===d.id);
    if(!entry) {errors.push("Missing door aperture "+d.id); continue;}
    const {portal:p,object,center}=entry;
    if(p.u1-p.u0<.85 || p.v1-p.v0<2 || (d.at!=null && Math.abs(d.at-center)>.04))
      errors.push("Misaligned door "+d.id);
    if(!d.between.includes("outside") || !anchor || !layout.cityRef || !world.city) continue;
    if(Math.hypot(object.pos[0]-layout.cityRef.pos[0],object.pos[2]-layout.cityRef.pos[2])>.05) continue;
    const yaw=world.city.yaw || 0;
    const [ox,oz]=world.city.origin;
    const x=anchor.threshold[0]-ox,z=anchor.threshold[2]-oz;
    if(Math.hypot(x*Math.cos(yaw)+z*Math.sin(yaw)-object.pos[0],z*Math.cos(yaw)-x*Math.sin(yaw)-object.pos[2])>.02 ||
       Math.abs(Math.sin(yaw+anchor.facingDeg*Math.PI/180-object.rotY))>.002)
      errors.push("Atlas threshold mismatch "+d.id);
  }
  for(const m of layout.marks || []) if(m.kind==="window"){
    const gap=links.find(l=>l.object?.id===m.id+"_frame");
    if(!gap || Math.abs(gap.center-m.pos[gap.portal.a===0?0:1])>.04) errors.push("Misaligned window "+m.id);
  }
  if(errors.length) throw new Error(errors.join(", "));
}
