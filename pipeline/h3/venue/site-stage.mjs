import {panel} from "./vertical-geometry.mjs";

export function siteLayout(plan, floor, focus) {
  const below = floor.level < 0;
  const vessel = plan.vessel;
  const aboard = vessel && (!vessel.building || focus.building === vessel.building);
  return {
    ...(below ? { underground:true } : {}),
    ...(plan.campus ? { campus:plan.campus } : {}),
    ...(aboard ? { vessel:{ ...vessel, elevation:floor.elevation } } : {}),
  };
}

function tunnel(room, height) {
  const [a,b,c,d] = room.rect;
  const along = d-b >= c-a;
  const span = along ? c-a : d-b;
  const length = along ? d-b : c-a;
  const parts = [];
  const beam = (x,y,z,w,h,t,color) => {
    const p = along ? [a+x,y,b+z] : [a+z,y,b+x];
    parts.push({ k:"box", id:room.id+"_rib_"+parts.length,p,s:along ? [w,h,t] : [t,h,w],c:color });
  };
  for (let z=1.5;z<length-0.5;z+=3) {
    for (const x of [0.17,span-0.17]) beam(x,(height-0.36)/2,z,0.13,height-0.36,0.15,"#667375");
    beam(span/2,height-0.28,z,span-0.23,0.14,0.16,"#808e90");
    beam(span/2,height-0.39,z,Math.min(1.1,span/2),0.06,0.14,"#d9efea");
  }
  if (parts.length) return { id:"lining_"+room.id,type:"dressing",parts };
}

function deckRail(room, doors, rooms) {
  doors = doors.map(link => {
    if (!link.between.includes(room.id) || link.wall) return link;
    const other = rooms.find(q => q.id !== room.id && link.between.includes(q.id));
    if (!other) return link;
    const [x,z,X,Z] = other.rect;
    const wall = room.rect[0] === X ? "left" : room.rect[2] === x ? "right" : room.rect[1] === Z ? "back" : "front";
    return { ...link,wall };
  });
  const [a,b,c,d] = room.rect;
  const parts = [], colliders = [];
  for (const [wall,x] of [["left",a+0.1],["right",c-0.1]]) {
    if (doors.some(l => l.between.includes(room.id) && l.wall === wall)) continue;
    for (const y of [0.53,1.07]) parts.push({ k:"box",id:room.id+"_rail_"+parts.length,p:[x,y,(b+d)/2],s:[0.075,0.05,d-b-0.2],c:"#bcc6c7" });
    for (let z=b+0.15;z<d-0.1;z+=1.6)
      parts.push({ k:"box",id:room.id+"_post_"+parts.length,p:[x,0.5,z],s:[0.055,1,0.055],c:"#647477" });
    colliders.push({ p:[x,0.55,(b+d)/2],s:[0.1,1.1,d-b-0.2] });
  }
  for (const [wall,z] of [["back",b+0.1],["front",d-0.1]]) {
    const exits = doors.filter(l=>l.between.includes(room.id) && l.wall === wall);
    const cuts = exits.map(l=>[l.at-(l.width ?? 1.5)/2,l.at+(l.width ?? 1.5)/2]).sort((l,r)=>l[0]-r[0]);
    let start = a+0.18;
    for (const [end,next] of [...cuts,[c-0.18,c]]) {
      if (end-start>0.1) {
        for (const y of [0.53,1.07]) parts.push({k:"box",id:room.id+"_rail_"+parts.length,p:[(start+end)/2,y,z],s:[end-start,0.05,0.075],c:"#bcc6c7"});
        colliders.push({p:[(start+end)/2,0.55,z],s:[end-start,1.1,0.1]});
        for (let x=start+0.05;x<end;x+=1.6)
          parts.push({k:"box",id:room.id+"_post_"+parts.length,p:[x,0.5,z],s:[0.055,1,0.055],c:"#647477"});
      }
      start = Math.max(start,next);
    }
  }
  return { id:room.id+"_rails",type:"dressing",parts,colliders };
}

export function fitSite(layout,world,blackout) {
  if (layout.campus) {
    world.campus = layout.campus;
    if (world.city && layout.campus.lot) world.city.omit = {lots:[layout.campus.lot], siteProps:true};
  }
  if (layout.underground || layout.vessel) {
    delete world.city;
    delete world.sky;
    world.prefabs = world.prefabs.filter(p => p.id !== "yard_test_ground");
  }
  if (layout.underground) {
    world.underground = true;
    world.background = "#151d22";
    world.lights = world.lights.filter(l => l.type === "point" || l.type === "spot");
    world.lights.push({type:"hemisphere",sky:"#b1c4c6",ground:"#495459",intensity:blackout ? 0.12 : 0.54});
    for (const light of world.lights) if (light.type === "point") light.intensity = 3.8;
  }
  if (layout.vessel) {
    world.vessel = layout.vessel;
    world.background = "#aacdda";
    if (world.outdoor) world.lights = [
      {type:"hemisphere",sky:"#f7fafd",ground:"#6b8087",intensity:1.4},
      {type:"directional",pos:[-4,8,3],target:[0,0,0],intensity:1.35,color:"#ffefd8"},
    ];
  }
  for (const room of layout.storey.rooms) {
    if (!world.rooms[room.id]) continue;
    if (room.kind === "cabin" && layout.vessel?.kind === "aircraft") {
      const [a,b,c,d] = room.rect;
      if (c-a < 2.55 || d-b < 4) throw new Error("Too little space for aircraft seating");
      const rows = Math.max(1,Math.floor((d-b-3)/1.1));
      world.prefabs.push({ id:room.id+"_seats", type:"aircraft_cabin", layout:c-a >= 4.05 ? "narrowbody" : "bizjet",
        pos:[(a+c)/2,0,(b+d)/2], rows, pitch:1.1, cockpit:false, galley:false, lights:false, seatsOnly:true,
        hideSides:["left","right","ceiling"] });
    }
    if (room.kind === "tunnel") {
      const ribs = tunnel(room,layout.storey.height);
      if (ribs) world.prefabs.push(ribs);
    }
    if (room.outdoor && room.kind !== "yard") {
      const paving = panel(room.id+"_surface",room.rect,0);
      paving.color = room.kind === "deck" ? "#75868a" : "#929a90";
      world.prefabs.push(paving);
      if (room.kind === "deck") world.prefabs.push(deckRail(room,layout.doors,layout.storey.rooms));
    }
  }
}
