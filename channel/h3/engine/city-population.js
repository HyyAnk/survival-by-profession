import { hash32, mulberry32 } from "../../atlas/kit/kit.mjs";
import { evacuationHubs, insideLot } from "./city-evacuation.js";
import { walkingSpace } from "./city-incident-space.js";
import { ZOMBIE_SHIRTS, ZOMBIE_SKINS, STREET_CUTS } from "./zombie-looks.js";
import { zombieManner } from "./zombie-acting.js";

const tau = 2*Math.PI;
const trousers = ["#373941","#393735","#414c56","#52463e","#384440"];
const pick = (rnd,values) => values[Math.floor(rnd()*values.length)];
const distance = ([x,z],[a,b]) => Math.hypot(x-a,z-b);
const centroid = points => [0,1].map(i => points.reduce((v,p) => v+p[i],0)/points.length);

function gatheringSites(layout,items,props,seed) {
  const sites = [], camps = new Map();
  function add(kind,id,at,count,radius,poly) {
    const key = hash32(seed+":"+kind+":"+id);
    sites.push({kind,key,at,count,radius,poly});
  }
  const lots = evacuationHubs(layout.lots);
  for (const p of items) {
    if (p.incidentRole === "assembly") {
      if (!camps.has(p.eventId)) camps.set(p.eventId,[]);
      camps.get(p.eventId).push(p.at);
    } else if (p.incidentRole === "impact") add("junction",p.memberId,p.at,13,16);
    else if (!p.prop && !p.incidentRole && hash32(seed+p.memberId)%9 === 0) add("wreck",p.memberId,p.at,3,7);
  }
  for (const [id,points] of camps) {
    const at = centroid(points);
    add("camp",id,at,26,17,lots.find(l => insideLot(l.poly,...at))?.poly);
  }
  for (const lot of lots) {
    const at = lot.center;
    if (sites.some(s => s.kind === "camp" && distance(s.at,at) < 38)) continue;
    const hub = /hospital|clinic|terminal|station|airport/.test(lot.what);
    add(hub ? "hub" : "square",lot.id ?? at,at,hub ? 25 : 11,hub ? 32 : 16,lot.poly);
  }
  for (const p of props) if (p.m === "street_kit" && p.p?.piece === "lamp" && hash32(seed+":"+p.at)%17 === 0) {
    add("walk",p.at,p.at,1,7);
  }
  const rank = {camp:0,hub:1,junction:2,square:3,wreck:4,walk:5};
  return sites.sort((a,b) => rank[a.kind]-rank[b.kind] || a.key-b.key);
}

// A surge in the first three days. Some members leave the block later, while
// the persistent ones retain their original identity, clothing and patrol.
function present(kind,hours,rnd,density) {
  const busy = kind === "camp" || kind === "hub" || kind === "junction";
  const arrival = (busy ? 1.5 : 3) + rnd()**1.7*(busy ? 31 : 58);
  const depart = rnd() < (busy ? .38 : .54) ? 65+rnd()*195 : Infinity;
  return rnd() < density && arrival <= hours && hours < depart;
}

function route(site,rnd,env,reserve) {
  const { streets, waterAt, surfaceAt, clear } = env;
  for (let attempt = 0; attempt < 14; attempt++) {
    const theta = rnd()*tau, r = site.radius*Math.sqrt(rnd());
    const x = site.at[0]+Math.sin(theta)*r, z = site.at[1]+Math.cos(theta)*r;
    const yaw = rnd()*tau, reach = attempt > 9 ? .38 : .85+rnd()*1.85;
    const dx = Math.sin(yaw)*reach, dz = Math.cos(yaw)*reach;
    if (clear.some(([a,b,radius]) => Math.hypot(x-a,z-b) < radius+reach+.8)) continue;
    const heights = [];
    for (let i = 0; i <= 8; i++) {
      const a = x+dx*(i/4-1), b = z+dz*(i/4-1);
      if (waterAt(a,b) || (site.poly && !insideLot(site.poly,a,b))) break;
      const walk = streets?.onWalk?.(a,b);
      if (!site.poly && !walk && !(site.kind === "junction" && streets?.inRoad?.(a,b))) break;
      if (site.poly && streets?.inRoad?.(a,b)) break;
      const y = surfaceAt(a,b);
      if (!Number.isFinite(y) || (i && Math.abs(y-heights[i-1]) > .19)) break;
      heights.push(y);
    }
    if (heights.length === 9 && reserve([x,z],yaw,reach)) return { x0:x, z0:z, dx,dz,yaw,reach,heights };
  }
}

export function populationPlan(env) {
  const { layout,disaster:d,regionAt,items,props,colliders } = env;
  if (!d?.day || d.world !== "W01" || !d.density.zombies || d.elapsedHours < 1.5) return [];
  const seed = `walkers:${d.world}:${layout.city}:${layout.frame?.origin_km}:${d.seed}`;
  const reserve = walkingSpace(colliders,props), members = [];
  for (const site of gatheringSites(layout,items,props,seed)) {
    const {hours} = regionAt(site.at);
    for (let i = 0; i < site.count; i++) {
      const id = site.key+"/"+i, rnd = mulberry32(hash32(id));
      const active = present(site.kind,hours,rnd,d.density.zombies);
      const path = route(site,rnd,env,reserve);
      if (!path || !active) continue;
      const speed = .32+.48*rnd(), pause = 1.9+4.6*rnd();
      members.push({ ...path, id, crowdId:site.key, localIdx:i, kind:site.kind,
        speed, pause, offset:rnd()*41, seed:rnd(), height:.93+.14*rnd(), sidePref:rnd()<.5 ? -1 : 1,
        manner:zombieManner(rnd()), streetCut:Math.floor(rnd()*STREET_CUTS), living:false,
        shirt:pick(rnd,ZOMBIE_SHIRTS), trousers:pick(rnd,trousers), skin:pick(rnd,ZOMBIE_SKINS) });
      if (members.length >= 640) return members;
    }
  }
  return members;
}

// Each half-cycle is a straight shuffle followed by a stationary half turn.
// Absolute time drives both position and gait, including reverse seeks.
export function walkerAt(m,t,out = {}) {
  const walk = 2*m.reach/m.speed, half = walk+m.pause;
  const phase = (t+m.offset)/half, leg = Math.floor(phase), reverse = leg%2 !== 0;
  const elapsed = (phase-leg)*half, u = Math.min(1,elapsed/walk);
  const turn = Math.max(0,Math.min(1,(elapsed-walk-m.pause*.33)/Math.min(1.45,m.pause*.62)));
  const progress = reverse ? 1-u : u, j = Math.min(7,Math.floor(progress*8));
  out.x = m.x0+m.dx*(progress*2-1);
  out.z = m.z0+m.dz*(progress*2-1);
  out.y = m.heights[j]+(m.heights[j+1]-m.heights[j])*(progress*8-j);
  out.yaw = m.yaw+Math.PI*((reverse ? 1 : 0)+turn*turn*(3-2*turn));
  out.walking = elapsed < walk;
  out.stateAge = out.walking ? elapsed : elapsed-walk;
  out.phase = u*2*m.reach/1.02 + m.seed;
  return out;
}
