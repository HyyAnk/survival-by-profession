import {resolveRoom,routeExists,volume} from "./plan-facts.mjs";

// Only the downstream rehearsal can resolve an unknown tagged rehearsal:true.
const unknown = (evidence,resolution="clarify")=>({status:"unknown",evidence,resolution});
const rehearse = evidence=>({...unknown(evidence,"rehearse"),rehearsal:true});
const check = (pass,evidence,fix="variant")=>({status:pass?"pass":"fail",evidence,resolution:pass?"reuse":fix});

function dimensions(room,{width,depth,height},limit) {
  const [x,z,X,Z]=room.rect;
  const evidence={required:{width,depth,height},available:{width:X-x,depth:Z-z,height:limit??null}};
  if (width>X-x || depth>Z-z || height>limit) return check(false,evidence);
  if (height!==undefined && limit==null) return unknown(evidence);
  return check(true,evidence);
}

// Try every left/back supporting edge of an axis-aligned free rectangle.
function fits([x,z,X,Z],w,d,obstacles) {
  const xs=[x,...obstacles.map(o=>o.rect[2])],zs=[z,...obstacles.map(o=>o.rect[3])];
  return xs.some(a=>a>=x && a+w<=X && zs.some(b=>b>=z && b+d<=Z &&
    obstacles.every(({rect:[l,t,r,u]})=>a>=r || a+w<=l || b>=u || b+d<=t)));
}

function displaySpace(room,prop,gap,limit) {
  if (!prop) return rehearse("Measure route clearance along the staged path");
  const {width,depth,height}=prop;
  const w=width+2*gap,d=depth+2*gap;
  const result=dimensions(room,{width:w,depth:d,height},limit);
  if (result.status==="fail") return result;
  const {obstacles}=room.facts;
  if (!obstacles || !height || !limit) return unknown({...result.evidence,missing:"Complete obstacle survey and model/ceiling height"});
  if (!fits(room.rect,w,d,obstacles)) return check(false,{...result.evidence,blocked:true},
    fits(room.rect,w,d,obstacles.filter(o=>!o.movable))?"refurnish":"variant");
  return result;
}

function feature(facts,room,layers,kind) {
  const upper=layers.slice(1);
  if (kind==="atrium") return upper.length>0;
  if (kind==="glazedGallery") {
    if (!upper.length) return false;
    return room.facts.glazedGallery ?? (upper.every(r=>r.facts.glazedGallery===true) ? true : undefined);
  }
  if (kind==="visibleStairs") {
    if (!facts.vertical.some(e=>e.kind==="stairs" && e.between.includes(room.id))) return false;
    return room.facts.visibleStairs;
  }
  if (kind==="hiddenBasement" && ![...facts.levels].some(n=>n<0)) return false;
  if (kind==="interchange" && !facts.vertical.length) return false;
  if (kind==="rooftopPool" && room.floor!==Math.max(...facts.levels)) return false;
  if (kind==="clearSpan") return room.facts.obstacles?.every(o=>o.movable);
  return room.facts[kind];
}

export function measure(need,needs,room,facts) {
  const {kind,value}=need;
  if (kind==="floors") return check(facts.storeys.length>=value,{levels:facts.storeys,minimum:value});
  if (kind==="room") {
    const target=resolveRoom(facts.rooms,value);
    return check(!!target && (!room || room===target || routeExists(facts,{from:room.id,to:target.id})),
      {requested:value,resolved:target?.id??null});
  }
  if (kind==="route") {
    if (!routeExists(facts,value)) return check(false,{unreachable:value});
    return rehearse({connected:value,missing:"Actor clearance and travel time"});
  }
  if (kind==="revisit") return unknown("Verify timeline predecessor","continuity");
  if (!room) return unknown("Resolve the active room");
  const layers=volume(facts,room);
  const height=room.facts.clearHeight;
  const limit=facts.height && !room.outdoor ? facts.height*layers.length : undefined;
  const ceiling=height??limit;
  if (height>limit) return check(false,"Clear height exceeds the available volume");
  switch (kind) {
    case "span": return check(layers.length>=value,{levels:layers.map(r=>r.floor),minimum:value});
    case "roomSize": return dimensions(room,value,ceiling);
    case "clearHeight": return ceiling ? check(ceiling>=value,{minimum:value,available:ceiling}) : unknown("Missing room height");
    case "display": case "clearance": {
      const peers=needs.filter(n=>n.priority==="required" || n.priority===need.priority);
      const gap=kind==="clearance"? value : Math.max(0,...peers.filter(n=>n.kind==="clearance").map(n=>n.value));
      const models=kind==="display"? [value]:peers.filter(n=>n.kind==="display").map(n=>n.value);
      if (models.length>1) return rehearse("Locate all display envelopes together");
      return displaySpace(room,models[0],gap,ceiling);
    }
    case "prop": {
      const props=room.facts.props;
      if (!props) return unknown({prop:value,missing:"Prop inventory"},"refurnish");
      return check(props.includes(value),{prop:value,inventory:props},"refurnish");
    }
    case "sightline": {
      const levels=layers.map(r=>r.floor+1);
      if (![value.from,value.to].every(n=>levels.includes(n))) return check(false,{required:value,shared:levels});
      return rehearse({required:value,shared:levels,missing:"Unobstructed ray between actors"});
    }
    case "camera": case "continuous": case "action": case "crowd":
      return rehearse({kind,value,missing:"Staged camera or movement evidence"});
    default: {
      const actual=feature(facts,room,layers,kind);
      return actual===undefined ? unknown({missing:kind,room:room.id}) : check(actual===value,{kind,actual,expected:value});
    }
  }
}
