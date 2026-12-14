import { applyVenueLighting } from "./venue-lighting.js";
import { componentBounds, isDoor } from "./venue-route.js";

export const VENUE_STATES = Object.freeze(["clean","abandoned","looted","barricaded","overrun"]);
export function environmentOptions({ state="clean", hour=12, power="normal", weather="clear" } = {}) {
  if (!VENUE_STATES.includes(state) || !["normal","blackout","emergency"].includes(power) ||
      !["clear","rain"].includes(weather) || !Number.isFinite(hour) || hour<0 || hour>=24)
    throw new Error("Invalid venue state, power, weather or hour");
  return { state, hour, power, weather };
}

function scatter(world, state) {
  const parts = [];
  const quantity = { abandoned:16, looted:24, barricaded:5, overrun:38 }[state];
  for (const [room,{ box:[a,b] }] of Object.entries(world.rooms || {})) {
    let seed = 1;
    for (const c of room) seed = (Math.imul(seed,31)+c.charCodeAt(0)) >>> 0;
    const random = () => (seed = (Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
    for (let i=0;i<quantity;i++) {
      const x = a[0]+(.12+.76*random())*(b[0]-a[0]), z = a[2]+(.12+.76*random())*(b[2]-a[2]);
      if (world.storey?.voids?.some(v=>v.floor && x>v.rect[0]-.4 && x<v.rect[2]+.4 && z>v.rect[1]-.4 && z<v.rect[3]+.4)) continue;
      const paper = i%3!==0;
      parts.push({ id:"wear_"+room+"_"+i, k:"decal", p:[x,a[1]+.021,z], n:"y", t:paper?"paper":"stain",
        s:paper?[.23,.31]:[.6,.42], r:random()*6.28, v:i%4, o:paper?.88:.63 });
    }
  }
  if (parts.length) world.prefabs.push({ id:"venue_floor_wear", type:"dressing", cut:"keep", parts });
}

// Fit on the reverse face if a perpendicular opening needs the space.
function boardOffset(p, yaw, size, doors) {
  const blocks = offset => doors.some(d => {
    if (d === p) return false;
    const dx = Math.abs(p.pos[0]+offset*Math.sin(yaw)-d.pos[0]);
    const dz = Math.abs(p.pos[2]+offset*Math.cos(yaw)-d.pos[2]);
    const side = Math.abs(Math.sin(d.rotY??0))>.5;
    const half = (d.width??1.2)/2+.2;
    return dx < size[0]/2 + (side ? .8 : half) && dz < size[2]/2 + (side ? half : .8);
  });
  return blocks(.19) && !blocks(-.19) ? -.19 : .19;
}

function boardOpening(p, doors) {
  const [x,y,z]=p.pos, door=isDoor(p);
  // Anchor to the frame with a 65 mm lap on each side, clear of adjacent openings.
  const shutter=p.type==="roller_shutter" && p.size;
  const width=(shutter ? Math.max(p.size[0],p.size[2]) : p.width??1.2)+.13;
  const height=shutter ? p.size[1] : p.height??2.2;
  const yaw=p.rotY??(shutter && p.size[2]>p.size[0] ? Math.PI/2 : 0), side=Math.abs(Math.sin(yaw))>.5;
  const size=side?[.047,.16,width]:[width,.16,.047];
  const offset=boardOffset(p,yaw,size,doors);
  const parts = [.21,.49,.75].map((u,i)=>({
    id:p.id+"_board_"+i, k:"box", p:[x+offset*Math.sin(yaw),y+height*(u-(door&&!shutter?0:.5)),z+offset*Math.cos(yaw)],
    s:size, c:["#956a44","#bb9566","#825739"][i] }));
  return { id:p.id+"_boards",type:"dressing",parts,cut:"keep",blocksSun:true,
    colliders:parts.map(({p:at,s})=>({p:at,s,...(door ? {barricadeFor:p.id} : {})})) };
}

// The automatic preset has no destination for contents. Keep a loaded support
// upright unless the venue first removes or moves everything resting on it.
function supportsDetail(world, component) {
  const {at:[x,y,z],half:[dx,dy,dz]} = componentBounds(component);
  const rests = ([u,v,w], bottom=v) => Math.abs(bottom-y-2*dy) <= .025 &&
    Math.abs(u-x) <= dx && Math.abs(w-z) <= dz;
  return world.prefabs.some(p => !component.prefabIds.includes(p.id) && (
    (p.type==="kit_item" && p.pos && rests(p.pos)) ||
    p.parts?.some(part => part.p && rests(part.p, part.p[1]-(part.k==="box" ? part.s[1]/2 : 0)))
  ));
}

function distress(world, state) {
  if (state==="clean") return;
  const doors = world.prefabs.filter(isDoor);
  const windows = world.prefabs.filter(p=>p.type==="window_frame");
  if (state==="barricaded") {
    for (const p of [...windows,...doors]) {
      if (isDoor(p)) Object.assign(p,{state:"locked",open:0});
      world.prefabs.push(boardOpening(p,doors));
    }
  }
  if (state==="overrun") {
    for (const p of doors) Object.assign(p,{state:"broken",open:1});
    for (const p of windows) {
      const [x,y,z] = p.pos, yaw=p.rotY||0;
      const n=Math.abs(Math.cos(yaw))>.5 ? (Math.cos(yaw)>0?"+z":"-z") : (Math.sin(yaw)>0?"+x":"-x");
      world.prefabs.push({id:p.id+"_damage",type:"dressing",cut:"keep",parts:[{
        id:p.id+"_crack",k:"decal",p:[x+.03*Math.sin(yaw),y,z+.03*Math.cos(yaw)],s:[p.width*.8,p.height*.92],t:"crack",n,v:1}]});
    }
  }
  const missing = new Set();
  for (const c of world.components || []) {
    const p = world.prefabs.find(p=>p.id===c.prefabIds[0]);
    if (state==="looted" && ["bottle","carton","computer"].includes(c.kind)) {
      c.prefabIds.forEach(id=>missing.add(id));
    } else if (state==="looted" && ["fridge","cabinet","file_cabinet"].includes(c.kind)) {
      c.open = true;
    } else if (p?.venueFit && (c.kind==="chair" && state==="abandoned" ||
        state==="overrun" && ["table","chair","shelf"].includes(c.kind)) && !p.venueFit.toppled) {
      const [w,h,d] = c.size, [lo,hi]=world.rooms[c.room].box, [x,,z]=c.at;
      const [dx,dz]=Math.abs(Math.sin(c.rotY))>.5?[h,w]:[w,h];
      if (x-dx/2<lo[0] || x+dx/2>hi[0] || z-dz/2<lo[2] || z+dz/2>hi[2]) continue;
      if (supportsDetail(world,c)) continue;
      p.venueFit.toppled=true;
      p.size=c.size=[w,d,h];
      c.condition="toppled";
      c.anchors={front:c.anchors.front,top:[x,c.at[1]+d,z]};
    }
  }
  if (state==="looted") for (const p of world.prefabs) {
    // The atlas shop_shelf stores loose stock only in its near-detail tier.
    if (p.item==="furniture" && p.params?.variant==="shop_shelf") p.lod=1;
    if (p.type==="kit_item" && ["bottle","crate","workstation"].includes(p.item)) missing.add(p.id);
  }
  if (missing.size) {
    world.prefabs=world.prefabs.filter(p=>!missing.has(p.id));
    if (world.components) world.components=world.components.filter(c=>!c.prefabIds.some(id=>missing.has(id)));
  }
  scatter(world,state);
}

// Always sample the same clean stage. No episode, plug-in or canon writes from a preview.
export function previewVenue(cleanWorld, options={}) {
  const world=structuredClone(cleanWorld);
  world.venueEnvironment=environmentOptions(options);
  distress(world,world.venueEnvironment.state);
  applyVenueLighting(world,world.venueEnvironment);
  return world;
}
