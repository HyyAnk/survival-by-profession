import { clearRoute, componentBounds, crossing, distance, initialDoor, isDoor } from "./venue-route.js";
import { SEATING } from "./clips/seating.js";
import { RECLINING } from "./clips/reclining.js";
import { DESK } from "./clips/desk.js";
import { POSTURE_TRANSITIONS } from "./clips/posture-transitions.js";
import { tableEdge } from "./table-edge.js";

const xz = p => [p[0],p[2]];
const finite = (v,n) => Array.isArray(v) && v.length===n && v.every(Number.isFinite);
function requireAction(ok,e,why) {
  if (!ok) throw new Error("Venue " + e.op + " at " + e.t0 + " (" + e.target + "): " + why);
}
function checkDestination(world, state, c, to, e) {
  requireAction(finite(to,3),e,"expected XYZ destination");
  const {half} = componentBounds(c), [lo,hi] = world.rooms[c.room].box;
  requireAction(to.every((v,i)=>v-(i===1?0:half[i])>=lo[i] && v+(i===1?2*half[i]:half[i])<=hi[i]),e,"outside room");
  for(const other of world.components || []) {
    if(other.id===c.id || state.carried.has(other.id) || other.room!==c.room) continue;
    const b=componentBounds(other,state.positions.get(other.id));
    const overlap=to.every((v,i)=>Math.abs(v-b.at[i]+(i===1?half[1]-b.half[1]:0))<half[i]+b.half[i]-.001);
    requireAction(!overlap,e,"occupied by "+other.id);
  }
  for(const hole of world.storey?.voids||[]) {
    const [x,z,X,Z]=hole.rect;
    requireAction(!hole.floor || to[0]+half[0]<=x || to[0]-half[0]>=X || to[2]+half[2]<=z || to[2]-half[2]>=Z,e,"over shaft");
  }
}
function resolveVertical(world, e, from, segment) {
  const link = world.storey?.connections.find(l=>l.id===e.target && l.kind===e.op);
  if(e.op==="stairs") {
    const key=link ? link.between.find(id=>world.rooms[id]) : null;
    const id=key ? key+(key===link.between[0]?"_up":"_down") : e.target;
    const stairs=world.prefabs.find(p=>p.type==="stairs" && p.id===id);
    requireAction(stairs?.from && stairs.to,e,"missing stair flight");
    const down=link ? key===link.between[1] : !!e.down;
    const start=down?stairs.to:stairs.from, end=down?stairs.from:stairs.to;
    requireAction(distance(from,xz(start))<.4,e,"start at the landing");
    Object.assign(segment,{clip:down?"stairs_down":"stairs_up",to:xz(end),stairs:{prefab:id,down}});
    return;
  }
  const key=link?.between.find(id=>world.rooms[id]);
  requireAction(key,e,"missing lift landing");
  const [lo,hi]=world.rooms[key].box;
  requireAction(from[0]>lo[0]+.35 && from[0]<hi[0]-.35 && from[1]>lo[2]+.35 && from[1]<hi[2]-.5,e,"start inside lift");
  e.landing=key;
  e.rise=(link.between[0]===key?1:-1)*link.rise;
  segment.ramp={to:e.rise,over:e.t1-e.t0};
}

function objectAction(world,state,e,from,s,c,p) {
  const door=p && isDoor(p);
  requireAction(door || c,e,"unknown component or door");
  requireAction(!["broken","toppled"].includes(c?.condition),e,"damaged component");
  const at=state.positions.get(e.target) || c?.at || p.pos;
  const offset=c ? at.map((n,i)=>n-c.at[i]) : [0,0,0];
  const focus=key=>c?.anchors[key]?.map((n,i)=>n+offset[i]);
  const face=point=>s.yaw=Math.atan2(point[0]-from[0],point[2]-from[1]);
  if(["open","close"].includes(e.op)) {
    requireAction((door || ["cabinet","file_cabinet","fridge"].includes(c?.kind)) && !["locked","broken"].includes(p?.state),e,"cannot operate target");
    const open=state.open.get(e.target) ?? (door ? initialDoor(p)>.9 : !!c?.open);
    requireAction(open!==(e.op==="open"),e,"already in requested state");
    state.open.set(e.target,!open);
    e.contact=focus("handle") || [at[0],1.03,at[2]];
    if(p?.type==="hinged_door") {
      const side=p.hinge==="right"?-1:1;
      const angle=p.rotY||0,w=p.width??1.15;
      e.leaf={pivot:[at[0]-side*w/2*Math.cos(angle),at[2]+side*w/2*Math.sin(angle)],
        angle,arm:side*(w-.12),turn:side*(p.swing==="out"?1:-1)*1.52};
    }
  } else if(e.op==="light") {
    requireAction(typeof e.on==="boolean" && !!focus("control"),e,"expected switch and on boolean");
    requireAction(!e.on || !world.venueEnvironment || world.venueEnvironment.power==="normal",e,"mains unavailable");
    e.contact=focus("control");
  } else if(e.op==="sit" || e.op==="rest") {
    const point=focus(e.op==="sit"?"seat":"rest");
    requireAction(point && distance(from,xz(point))<1.35,e,"start beside seat or bed");
    e.contact=point;
    s.clip=e.op==="sit"?"sit_chair":"lie_back";
    s.yaw=c.rotY;
    if(e.posture) {
      const seated=e.op==="sit";
      const choices=seated?[...SEATING,...DESK.filter(d=>d.desk&&!d.stand)]:
        [...RECLINING,...POSTURE_TRANSITIONS.filter(d=>d.bedTurn||/^(roll_|left_|right_|prone_to_)/.test(d.name))];
      const clip=choices.find(d=>d.name===e.posture);
      requireAction(clip,e,"invalid posture for target");
      s.clip=clip.name;
      s.support={kind:seated?"seat":"bed",at:point,floor:at[1],width:c.size[0],depth:c.size[2]};
      if(e.mood) s.mood=e.mood;
      if(clip.desk) {
        const table=world.components.find(d=>d.id===e.table&&d.kind==="table"&&d.room===c.room);
        requireAction(table?.anchors.top && !["broken","toppled"].includes(table.condition),e,"missing table");
        const pos=state.positions.get(table.id)??table.at;
        const edge=tableEdge(point,c.rotY,pos,table.rotY,table.size);
        requireAction(edge!=null && edge>=.08 && edge<=.55,e,"table outside seat");
        s.support.table={height:pos[1]+table.anchors.top[1]-table.at[1]-at[1],edge};
      }
    }
    return;
  } else if(e.op==="pickup" || e.op==="place") {
    requireAction(!!focus("grip"),e,"not portable");
    const carrier=state.carried.get(c.id);
    if(e.op==="pickup") {
      requireAction(!carrier && ![...state.carried.values()].includes(e.actor),e,"hand or prop occupied");
      state.carried.set(c.id,e.actor);
      e.contact=focus("grip");
    } else {
      requireAction(carrier===e.actor,e,"not carrying target");
      checkDestination(world,state,c,e.to,e);
      state.carried.delete(c.id);
      state.positions.set(c.id,e.to);
      e.contact=e.to.map((v,i)=>v+c.anchors.grip[i]-c.at[i]);
    }
    if(e.contact[1]<.55) s.clip="pick_floor";
  } else if(e.op==="push" || e.op==="move") {
    requireAction(c && ["chair","sofa","table","cabinet","shelf","carton"].includes(c.kind) && !state.carried.has(c.id),e,"not movable");
    checkDestination(world,state,c,e.to,e);
    requireAction(e.to[1]===at[1] && distance(from,xz(focus("front")))<.45,e,"start at front, move horizontally");
    const by=e.to.map((v,i)=>v-at[i]);
    s.to=[from[0]+by[0],from[1]+by[2]];
    s.clip="push_heavy";
    e.contact=focus("front");
    e.contact[1]+=Math.min(.9,c.size[1]*.8);
    const {half}=componentBounds(c);
    clearRoute(world,state,xz(at),xz(e.to),e,Math.max(half[0],half[2]));
    clearRoute(world,state,from,s.to,e);
    state.positions.set(c.id,e.to);
    return;
  } else throw new Error("Unknown venue action " + e.op);
  requireAction(distance(from,xz(e.contact))<1.35,e,"contact out of reach");
  face(e.contact);
}

// The high-level action list owns only the named actors' motion. Recompilation is deterministic.
export function prepareVenue(world, scene) {
  if(scene.venueActions===undefined) return scene;
  if(!Array.isArray(scene.venueActions)) throw new Error("Expected venueActions array");
  const actors={...scene.actors}, events=[], current=new Map();
  const state={events:new Map(),carried:new Map(),positions:new Map(),open:new Map()};
  const components=new Map((world.components||[]).map(c=>[c.id,c]));
  const prefabs=new Map(world.prefabs.map(p=>[p.id,p]));
  for(const raw of scene.venueActions) {
    const {actor,op,target,t0,t1,to,on,down}=raw;
    const e={actor,op,target,t0,t1,to,on,down};
    if (raw.posture!=null) {
      requireAction(["sit","rest"].includes(op)&&typeof raw.posture==="string"&&raw.posture.length,e,"invalid posture");
      Object.assign(e,{posture:raw.posture,mood:raw.mood,table:raw.table});
    }
    requireAction(Number.isFinite(scene.duration) && Number.isFinite(t0)&&Number.isFinite(t1)&&t0>=0&&t1>t0&&t1<=scene.duration,e,"invalid time");
    requireAction(!events.length || events.at(-1).t0<=t0,e,"unordered actions");
    const spec=Object.hasOwn(actors,actor) && actors[actor];
    requireAction(finite(spec?.motion?.start?.pos,2),e,"missing actor motion.start.pos");
    if(!current.has(actor)){
      current.set(actor,{pos:spec.motion.start.pos,end:0});
      actors[actor]={...spec,motion:{start:spec.motion.start,segs:[]}};
    }
    const cursor=current.get(actor), from=cursor.pos;
    requireAction(!cursor.transferred,e,"cut to the destination floor after a transfer");
    requireAction(t0>=cursor.end,e,"overlapping actor actions");
    const segs=actors[actor].motion.segs;
    if(t0>cursor.end) segs.push({t0:cursor.end,clip:"idle_alert"});
    const s={t0,clip:"idle_alert"};
    const p=prefabs.get(target),c=components.get(target);
    if(op==="walk" || op==="enter" || op==="exit") {
      requireAction(op==="walk" ? !target && finite(to,2) : p && isDoor(p),e,"invalid route");
      const destination=op==="walk"?to:crossing(p,from,e);
      clearRoute(world,state,from,destination,e);
      Object.assign(s,{clip:"walk",to:destination,settle:true});
    } else if(op==="lift" || op==="stairs") resolveVertical(world,e,from,s);
    else objectAction(world,state,e,from,s,c,p);
    if(target) {
      const series=state.events.get(target)||[];
      requireAction(!series.length || series.at(-1).t1<=t0,e,"target already in use");
      series.push(e);
      state.events.set(target,series);
    }
    events.push(e);
    segs.push(s);
    cursor.transferred=op==="lift" || op==="stairs";
    cursor.pos=s.to || from;
    cursor.end=t1;
  }
  for(const [actor,cursor] of current) if(cursor.end<=scene.duration)
    actors[actor].motion.segs.push({t0:cursor.end,clip:"idle_alert"});
  return {...scene,actors,venueTimeline:events};
}

// Keep the same moving openings for scene validation, camera framing and rendering.
export function venueWorld(world,scene) {
  if(!scene.venueTimeline) return world;
  const tracks=Map.groupBy(scene.venueTimeline.filter(e=>["open","close"].includes(e.op)),e=>e.target);
  const liftRooms=scene.venueTimeline.filter(e=>e.op==="lift").map(e=>e.landing);
  return {...world,prefabs:world.prefabs.filter(p=>!liftRooms.some(id=>p.id==="ceil_"+id || p.id==="floor_"+id || p.id?.startsWith("lamp_"+id+"_")))
    .map(p=>tracks.has(p.id)?{...p,venueDoors:tracks.get(p.id)}:p)};
}
