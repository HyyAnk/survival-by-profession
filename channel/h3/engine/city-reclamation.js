import { hash32, mulberry32 } from "../../atlas/kit/kit.mjs";
import { plantingSpace } from "./city-incident-space.js";

const tau = 2*Math.PI;
const offsets = [[.85,0],[-.85,0],[0,.85],[0,-.85]];
const camp = p => p.incidentRole === "assembly";

// A centre and a small spray of neighbours form one colony. Coordinates and
// species are independent of time, so new growth does not reshuffle older roots.
function* colonies(items,props,seed) {
  for (const p of items) {
    if (p.prop && !camp(p) && !["broken_hydrant","rubble_mound","fallen_pole"].includes(p.p.piece)) continue;
    const rnd = mulberry32(hash32(seed+p.memberId));
    const yaw = (p.rot ?? 0)*Math.PI/180, c = Math.cos(yaw), s = Math.sin(yaw);
    const long = p.m === "bus" ? 6 : p.m === "truck" ? 4 : 2.4;
    const width = p.m === "bus" ? 1.75 : 1.17;
    const n = camp(p) ? 12 : p.prop ? 2 : long > 3 ? 9 : 5;
    for (let i=0;i<n;i++) {
      const u = (i%2 ? 1 : -1)*(camp(p) ? 1+rnd()*6 : width+.27+rnd()*1.15);
      const v = (rnd()-.5)*(camp(p) ? 13 : long*2+.9);
      yield { x:p.at[0]+u*c+v*s, z:p.at[1]-u*s+v*c, kind:camp(p) ? "camp" : "wreck", key:rnd() };
    }
  }
  for (const p of props) {
    if (p.m !== "street_kit" || !["lamp","tree","bench"].includes(p.p?.piece)) continue;
    const rnd = mulberry32(hash32(seed+p.at+":"+p.p.piece));
    if (rnd()>.67) continue;
    const angle = rnd()*tau;
    for (let i=0;i<3;i++) {
      const a = angle+i*2.1, radius = 1.1+rnd()*.95;
      yield { x:p.at[0]+radius*Math.cos(a), z:p.at[1]+radius*Math.sin(a), kind:"verge", key:rnd() };
    }
  }
}

function onPaving(x,z,r,slab) {
  const dx = x-slab.center[0], dz = z-slab.center[1];
  const c = Math.cos(slab.yaw ?? 0), s = Math.sin(slab.yaw ?? 0);
  return Math.abs(dx*c-dz*s) < slab.width/2+r && Math.abs(dx*s+dz*c) < slab.depth/2+r;
}

function allowed(x,z,r,kind,env,free) {
  const { streets,clear,paving,waterAt } = env;
  if (clear.some(([a,b,d]) => Math.hypot(x-a,z-b)<d+r) || paving.some(p=>onPaving(x,z,r,p))) return false;
  if (waterAt(x,z) || !free(x,z,r)) return false;
  if (streets?.inRoad(x,z)) return kind === "wreck";
  if (!streets?.onWalk(x,z)) return kind === "camp";
  // Leave a continuous centre strip on wide pedestrian routes.
  return offsets.some(([a,b]) => !streets.onWalk(x+a,z+b));
}

export function wildPlantSites(env,props,walkers) {
  const { disaster,layout,items,colliders,recovery,surfaceAt } = env;
  if (!recovery?.growth) return [];
  const free = plantingSpace(colliders,props,walkers);
  const seed = `wild:${layout.city}:${disaster.seed}:`;
  const sites = [], growth = recovery.growth;
  for (const centre of colonies(items,props,seed)) {
    const rnd = mulberry32(hash32(seed+centre.key));
    const start = rnd()**1.6*.88;
    if (growth <= start) continue;
    const height = Math.sqrt((growth-start)/(1-start));
    const shrub = rnd()<.32 && start>.08;
    const size = .57+.58*rnd();
    for (let i=0;i<5;i++) {
      const a = rnd()*tau, d = i ? .25+rnd()*.92 : 0;
      const x = centre.x+Math.cos(a)*d, z = centre.z+Math.sin(a)*d;
      const woody = shrub && !i;
      const scale = size*(i ? .36+.56*rnd() : 1);
      const r = scale*(woody ? .54 : .31);
      if (height < i*.16 || !allowed(x,z,r,centre.kind,env,free)) continue;
      const y = surfaceAt(x,z);
      if (!Number.isFinite(y) || offsets.some(([a,b]) => {
        const u = x+a*r, v = z+b*r;
        return env.waterAt(u,v) || !(Math.abs(surfaceAt(u,v)-y)<.21);
      })) continue;
      sites.push({ x,y,z,angle:a,scale:scale*(.18+.82*height),woody,kind:centre.kind,tone:centre.key });
      if (sites.length >= 36000) return sites;
    }
  }
  return sites;
}
