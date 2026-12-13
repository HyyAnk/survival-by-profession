import palette from "../../../../channel/atlas/kit/palette.json" with {type:"json"};
import {fitFeatures} from "./blockout-features.mjs";

const round=n=>Math.round(n*1e5)/1e5;
const vec=p=>p.map(round);
const color=slot=>Array.isArray(palette.slots[slot])?palette.slots[slot][0]:palette.slots[slot];

function builder() {
  const boxes=[],prefabs=[],parts=[],colliders=[];
  function box(kind,p,s,slot,walkable=false) {
    if (!p.every(Number.isFinite) || !s.every(n=>Number.isFinite(n)&&n>0)) throw new Error("Invalid "+kind+" block");
    const b={id:kind+"_"+boxes.length,kind,p:vec(p),s:vec(s),walkable};
    boxes.push(b);
    parts.push({id:b.id,k:"box",p:b.p,s:b.s,c:color(slot)});
    if (!walkable) colliders.push({p:b.p,s:b.s});
    return b;
  }
  function guard(x,z,w,d,y,glazed) {
    const horizontal=w>d;
    if (!glazed) {
      box("rail",[x,y+.55,z],[w,1.1,d],"metal_dark");
      return;
    }
    const length=Math.max(w,d),height=2.48;
    // Use the actual H3 transparent pane. The proxy has a solid collision volume
    // but a ray can see through the glazed part between its frame edges.
    const id="glass_"+boxes.length,p=vec([x,y+height/2,z]),s=vec([w,height,d]);
    prefabs.push({id,type:"window_frame",pos:p,width:length-.12,height,depth:.04,
      clear:true,glass:true,mullions:0,rotY:horizontal?0:Math.PI/2,color:color("metal_dark")});
    boxes.push({id,kind:"glass",p,s,transparent:true});
    colliders.push({p,s});
    for (const side of [-1,1]) {
      const shift=side*(length/2-.09);
      boxes.push({id:id+"_jamb_"+side,kind:"frame",p:vec([x+(horizontal?shift:0),p[1],z+(horizontal?0:shift)]),
        s:[.06,height,.06]});
      boxes.push({id:id+"_cap_"+side,kind:"frame",p:vec([x,y+(side>0?height-.03:.035),z]),
        s:vec([w,side>0?.06:.07,d])});
    }
  }
  prefabs.push({id:"blockout",type:"dressing",parts,colliders});
  return {box,guard,boxes,prefabs};
}

function envelope(draw,floor,plan,hole,spec) {
  const {box,guard}=draw;
  const {level,elevation:y,rooms:[room]}=floor;
  const [a,b,c,d]=room.rect;
  const H=spec.height, mid=(a+c)/2;
  function slab(x,z,X,Z) {
    box("floor",[(x+X)/2,y-.1,(z+Z)/2],[X-x,.2,Z-z],"concrete",true);
  }
  if (!hole) slab(a,b,c,d);
  else {
    const [x,z,X,Z]=hole;
    slab(a,b,c,z); slab(a,Z,c,d); slab(a,z,x,Z); slab(X,z,c,Z);
    const glazed=room.kind==="gallery" && spec.glass;
    for (const side of [x,X]) guard(side,(z+Z)/2,.09,Z-z,y,glazed);
    for (const edge of [z,Z]) {
      const start=edge===z && level===spec.levels-1?x:x+2;
      if (X-start>.2) guard((start+X)/2,edge,X-start-.1,.09,y,glazed);
    }
  }
  const h=room.outdoor?1.15:H-.2;
  const wall=(x,z,w,t)=>box(room.outdoor?"parapet":"wall",[x,y+h/2,z],[w,h,t],room.outdoor?"metal_dark":"wall_a");
  for (const x of [a+.08,c-.08]) wall(x,(b+d)/2,.16,d-b);
  wall(mid,d-.08,c-a-.32,.16);
  if (level===0) {
    const {at,width,height}=plan.doors[0];
    const left=at-width/2,right=at+width/2;
    wall((a+.16+left)/2,b+.08,left-a-.16,.16);
    wall((right+c-.16)/2,b+.08,c-right-.16,.16);
    box("lintel",[at,y+(h+height)/2,b+.08],[width,h-height,.16],"wall_b");
  } else wall(mid,b+.08,c-a-.32,.16);
  if (level===spec.levels-1 && !room.outdoor)
    box("ceiling",[mid,y+H-.1,(b+d)/2],[c-a,.2,d-b],"wall_b");
}

function flight(draw,opening,lower,upper,anchors) {
  const [a,b,,d]=opening.rect;
  const x=a+1, y=lower.elevation, top=upper.elevation;
  const steps=Math.ceil((top-y)/.18), rise=(top-y)/steps, run=(d-b)/steps;
  const from=lower.rooms[0].id,to=upper.rooms[0].id;
  const points=[anchors[from],[x,y,b-1.2],[x,y,b]];
  for (let i=0;i<steps;i++) {
    const level=y+rise*(i+1), z=b+run*(i+.5);
    draw.box("tread",[x,level-.08,z],[1.8,.16,run],"stone",true);
    for (const side of [-1,1]) {
      draw.box("baluster",[x+.86*side,level+.49,z],[.045,.98,.045],"metal_dark");
      draw.box("handrail",[x+.86*side,level+1,z],[.07,.06,run],"wood");
    }
    points.push([x,level,z]);
  }
  points.push([x,top,d],[x,top,d+1.2],[a-1.25,top,d+1.2],[a-1.25,top,b-1.2],anchors[to]);
  return {from,to,via:"stairs",points:points.map(vec),steps,width:1.8};
}

export function makeBlockout(plan,spec) {
  const draw=builder(), {boxes,prefabs}=draw;
  const anchors={},openings=[],routes=[],geometry={},rooms={};
  const blockout={boxes,prefabs,anchors,openings,routes,rooms};
  for (const [i,floor] of plan.floors.entries()) {
    const {level,elevation:y,rooms:[room]}=floor;
    const [a,b,c,d]=room.rect, id=room.id;
    const hole=i?[a+2.6,b+2.6,room.kind==="gallery"?c-2.6:a+4.6,d-2.6]:null;
    anchors[id]=vec([(a+c)/2,y,b+1.4]);
    rooms[id]={box:[[a,y,b],[c,y+spec.height,d]],outdoor:room.outdoor};
    geometry[id]={clearHeight:(room.kind==="atrium"?spec.levels:1)*spec.height-.2,
      obstacles:[],props:[],visibleStairs:plan.verticalLinks.length>0,glazedGallery:spec.glass,
      rooftopPool:room.outdoor,hiddenBasement:spec.basement,interchange:spec.transfer};
    if (i<plan.floors.length-1) geometry[id].obstacles.push({rect:[a+2.6,b+2.6,a+4.6,d-2.6]});
    if (hole) {
      const opening={room:id,level,rect:hole};
      openings.push(opening);
      routes.push(flight(draw,opening,plan.floors[i-1],floor,anchors));
      geometry[id].obstacles.push({rect:hole});
    }
    envelope(draw,floor,plan,hole,spec);
  }
  fitFeatures(draw,plan,spec,blockout,geometry);
  return {blockout,geometry};
}
