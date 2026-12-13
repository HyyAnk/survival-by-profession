import {distance,inspectWalk,mix,point} from "./rehearsal-space.mjs";

function itinerary(routes,{from,to,via}) {
  const queue=[{at:from,points:[],used:[]}],seen=new Set();
  for (const {at,points,used} of queue) {
    if (at===to && used.length && (!via || used.includes(via))) return points;
    if (seen.has(at)) continue;
    seen.add(at);
    if (at==="outside" && from!=="outside") continue;
    for (const route of routes) {
      if (![route.from,route.to].includes(at)) continue;
      const forward=at===route.from;
      const next=forward ? route.points : route.points.slice().reverse();
      if (!next?.length || !next.every(point) || (points.length && distance(points.at(-1),next[0])>.01)) continue;
      queue.push({at:forward?route.to:route.from,points:points.concat(next.slice(points.length?1:0)),used:[...used,route.via]});
    }
  }
  return [];
}

function timed(actor,points,start,run) {
  const times=[start];
  for (let i=1;i<points.length;i++) {
    const a=points[i-1], b=points[i];
    const speed=Math.abs(a[1]-b[1])>.01 ? 1 : run?2.8:1.35;
    times.push(times.at(-1)+distance(a,b)/speed);
  }
  return {actor,points,times,seconds:times.at(-1)-start};
}

function at({points,times},t) {
  const i=times.findIndex(v=>v>=t);
  if (i<1) return i===0?points[0]:points.at(-1);
  return mix(points[i-1],points[i],(t-times[i-1])/(times[i]-times[i-1]));
}

// Minimise simultaneous separation on each interval of constant velocity.
export function collision(a,b) {
  const start=Math.max(a.times[0],b.times[0]), end=Math.min(a.times.at(-1),b.times.at(-1));
  if (end<start) return null;
  const delta=t=>at(a,t).map((v,i)=>v-at(b,t)[i]);
  const times=[start,...[...a.times,...b.times].filter(t=>t>start&&t<end).sort((u,v)=>u-v),end];
  for (let i=1;i<times.length;i++) {
    const t=times[i-1], p=delta(t), d=delta(times[i]).map((v,i)=>v-p[i]);
    const k=Math.min(1,Math.max(0,-(p[0]*d[0]+p[2]*d[2])/(d[0]**2+d[2]**2||1)));
    if (Math.hypot(p[0]+k*d[0],p[2]+k*d[2])<.54 && Math.abs(p[1]+k*d[1])<1.83)
      return {actors:[a.actor,b.actor],time:t+k*(times[i]-t)};
  }
  return null;
}

function scheduled(block,needs) {
  const paths=needs.filter(n=>n.kind==="route").map(n=>n.value);
  if (paths.length) return paths;
  const {entrance,platforms,pool,hatch,routes}=block;
  if (platforms?.length>=2) return ["lead","follower"].map((actor,i)=>({
    actor,from:platforms[0].room,to:platforms.at(-1).room,delay:i*2,transfer:true,
  }));
  if (hatch) return [{from:hatch.connects[1],to:hatch.connects[0]}];
  if (pool) return [{from:entrance.room,to:routes.at(-1)?.to}];
  return [{from:"outside",to:entrance.room}];
}

export function walk(block,boxes,needs,options={}) {
  const {routes,entrance,hatch,platforms}=block;
  const result={routes:[],issues:[]};
  if (!entrance || !point(entrance.point) || !Array.isArray(routes)) return {...result,issues:["missing entrance routes"]};
  const run=needs.some(n=>n.kind==="action" && n.value==="run");
  const clearance=block.display ? 0 : Math.max(0,...needs.filter(n=>n.kind==="clearance").map(n=>n.value));
  const width=Math.max(.54,clearance);
  const entry=itinerary(routes,{from:"outside",to:entrance.room});
  const entryIssue=inspectWalk(boxes,entry,entrance,width);
  if (entryIssue || entrance.width<width || entrance.height<1.86) result.issues.push(entryIssue||"entrance clearance");
  for (const [i,request] of scheduled(block,needs).entries()) {
    const points=itinerary(routes,request);
    if (request.transfer && points.length) {
      points.unshift(platforms[0].point);
      points.push(platforms.at(-1).point);
    }
    const actor=request.actor??"actor_"+i;
    if (points.length && !request.transfer) {
      const anchored=(name,p)=>name==="outside" ? distance(p,entrance.point)<=1.1 :
        point(block.anchors[name]) && distance(p,block.anchors[name])<.01;
      if (!anchored(request.from,points[0]) || !anchored(request.to,points.at(-1)))
        result.issues.push(actor+" route does not reach both anchors");
    }
    if (hatch && !hatch.open && points.some(p=>p[1]<0)) result.issues.push("closed hatch");
    const issue=inspectWalk(boxes,points,entrance,width);
    if (issue) { result.issues.push(actor+" "+issue); continue; }
    const start=options.starts?.[actor]??request.delay??0;
    if (!Number.isFinite(start)||start<0) throw new TypeError("Invalid actor start time");
    const route=timed(actor,points,start,run);
    if (route.times.at(-1)>options.seconds) result.issues.push(actor+" exceeds available time");
    for (const prior of result.routes) {
      const hit=collision(prior,route);
      if (hit) result.issues.push("collision "+hit.actors.join("/")+" at "+hit.time.toFixed(2)+"s");
    }
    result.routes.push(route);
  }
  return result;
}
