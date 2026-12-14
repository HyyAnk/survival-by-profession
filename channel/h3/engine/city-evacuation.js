import { hash32, mulberry32 } from "../../atlas/kit/kit.mjs";

const major = new Set(["arterial", "freeway", "drive"]);
const distance = (a,b) => Math.hypot(a[0]-b[0], a[1]-b[1]);
const angle = ([x,z]) => Math.atan2(x,z) * 180 / Math.PI;
const dot = (a,b) => a[0]*b[0] + a[1]*b[1];

export function evacuationHubs(lots) {
  return (lots ?? []).filter(l => l.poly?.length >= 3 &&
    /plaza|park$|hospital|clinic|terminal|station|airport/.test(l.what ?? "") && l.what !== "gas_station")
    .map(l => ({ ...l, center: [0,1].map(k => l.poly.reduce((n,p) => n + p[k], 0) / l.poly.length) }));
}

function approaches(junctions, lots, seed) {
  const sites = evacuationHubs(lots), choices = [];
  for (const j of junctions) {
    const arms = j.arms.filter(a => major.has(a.cls) && a.cw >= 4.6);
    if (j.arms.length < 3 || !arms.length) continue;
    let hub, nearest = 48;
    for (const site of sites) for (const p of site.poly) {
      const d = distance(j.p, p);
      if (d < nearest) { nearest = d; hub = site; }
    }
    const key = hash32(`junction:${seed}:${j.p}`);
    const toward = hub && hub.center.map((v,i) => v - j.p[i]);
    const score = a => a.cw + (toward ? dot(a.dir, toward) : 0);
    const arm = arms.sort((a,b) => score(b)-score(a))[0];
    const priority = (hub ? 100 - nearest : 0) + arm.cw + key / 4294967296;
    choices.push({ at: j.p, arm, hub, priority, key });
  }
  return choices.sort((a,b) => b.priority - a.priority);
}

export function insideLot(poly, x, z) {
  let hit = false;
  for (let i = 0, j = poly.length-1; i < poly.length; j = i++) {
    const [a,b] = poly[i], [c,d] = poly[j];
    if ((b > z) !== (d > z) && x < a + (z-b)*(c-a)/(d-b)) hit = !hit;
  }
  return hit;
}

// Longitudinal offsets run away from the obstruction. All queue noses point back at it.
function frame({ at, arm }) {
  const [dx,dz] = arm.dir;
  const point = (s,t) => [at[0]+dx*s-dz*t, at[1]+dz*s+dx*t];
  return { point, yaw: angle([-dx,-dz]) };
}

function queue(site, add, capacity, density) {
  const { point, yaw, rnd, road } = site;
  const bus = site.hub || rnd() < .52;
  const m = bus ? "bus" : "truck";
  const variant = bus ? (site.arm.cw >= 6 ? "city" : "minibus") : "box";
  const state = bus && rnd() < .48 ? "overturned" : "wrecked";
  const tilt = (rnd() < .5 ? -1 : 1) * (62 + rnd()*16);
  if (!add({ at: site.at, rot: yaw+tilt, m, p: { variant, state }, role: "impact", surface: road })) return 0;
  let count = 1;
  const lanes = site.arm.cw >= 6.1 ? 2 : 1;
  const rows = Math.max(2, Math.ceil((site.hub ? 8 : 4 + Math.floor(3*rnd())) * density.traffic));
  // Approach in the same lane as vehiclePose. Stagger the two files independently.
  const next = [8.4, 9.1 + 2*rnd()];
  for (let row = 0; row < rows && count < capacity; row++) {
    for (let lane = 0; lane < lanes && count < capacity; lane++) {
      const offset = lane ? 4.6 : 1.62;
      const s = next[lane];
      next[lane] += (row === 1 || row === 2 ? 6.45 : 5.85) + rnd()*1.35;
      const rot = yaw + (rnd()-.5)*(row < 2 ? 23 : 13);
      const at = point(s, -offset + (rnd()-.5)*.53);
      const delay = row * (.58 + row*.053) + lane*.18;
      const van = row === 2 && !lane;
      const variant = van ? "minivan" : ["sedan","estate","suv","hatchback"][Math.floor(rnd()*4)];
      const p = { variant, state: row === 0 ? "wrecked" : null };
      if (add({ at, rot, m: van ? "van" : "car", p, surface: road, delay, role: "queue" })) {
        site.tail = Math.max(site.tail, s);
        count++;
      }
    }
  }
  // A collision beyond the obstruction and cars slewed into the opposing lane.
  for (const [s,t,turn] of [[-8.5,1.6,157],[9.5,3.1,-38],[16,2.85,-20]]) {
    if (count >= capacity) break;
    if (add({ at: point(s,t), rot: yaw+turn+(rnd()-.5)*14, m: "car", p: { variant: rnd() < .5 ? "sedan" : "suv", state: "wrecked" },
      delay: .3 + count*.08, role: "crash", surface: road })) count++;
  }
  return count;
}

function roadside(site, add, density) {
  const { point, yaw, road, rnd } = site;
  const figures = mulberry32(hash32("figures:" + site.key));
  for (const [s,t,delay] of [[-10,-2,1.6],[19,2,3.8],[33,3.5,6.2],[46,1,9.2]]) {
    if (s > site.tail || figures() >= density.bodies * .8) continue;
    add({ at: point(s,t), rot: yaw + figures()*180, m: "apocalypse_remains",
      p: { piece: "corpse_slump", pose: s < 0 ? "prone" : "crawl_reach" },
      pad: 1.4, solid: false, delay, role: "roadside", surface: road });
  }
  if (!density.debris) return;
  for (const [s,t,piece,delay] of [[-6,-2,"skid_scorch",0],[5,1,"glass_spill",.1],
    [14,.9,"luggage_spill",2],[22,.7,"paper_scatter",3],[29,1.8,"luggage_spill",5],
    [39,.8,"cart_tipped",8],[48,2,"luggage_spill",10]]) {
    if (rnd() > density.debris || s > site.tail + 2) continue;
    add({ at: point(s,t), rot: yaw + (piece === "skid_scorch" ? 0 : rnd()*90),
      m: "apocalypse_debris", p: { piece }, pad: .95, solid: false, delay, role: "spill", surface: road });
  }
}

function evacuation(site, add, density) {
  const { point, yaw, hub, arm, at, rnd } = site;
  const side = Math.sign(dot(hub.center.map((v,i) => v - at[i]), [-arm.dir[1],arm.dir[0]])) || 1;
  const surface = (x,z) => insideLot(hub.poly,x,z) && !site.road(x,z);
  const place = (s,t,turn,m,p,pad,delay,solid = true) => add({
    at: point(s,side*t), rot: yaw+turn*side, m, p, pad, delay, solid, surface, role: "assembly",
  });
  const edge = arm.cw + 10;
  let vehicles = 0;
  for (const [s,t,turn] of [[17,edge+2,14],[38,edge,-18]]) {
    if (place(s,t,turn,"van",{ variant: s === 17 ? "ambulance" : "panel", state: "abandoned" },1,1.4)) vehicles++;
  }
  if (vehicles && mulberry32(hash32("assembly:" + site.key))() < density.bodies) {
    place(19,edge+6,54,"apocalypse_remains",{ piece: "corpse_slump", pose: "prone" },1.4,5,false);
  }
  if (density.debris > 0) {
    let shelters = 0;
    for (const [s,t,turn] of [[24,edge+1,4],[31,edge+1,-10],[25,edge+8,19],[39,edge+9,-28]]) {
      if (rnd() <= density.debris && place(s,t,turn,"apocalypse_infra",
        { piece: "checkpoint_ruin", variant: s === 39 ? "a" : "b" },2.6,3)) shelters++;
    }
    if (!vehicles && !shelters) return 0;
    for (let i = 0; i < 26; i++) {
      if (rnd() > density.debris) continue;
      const piece = ["luggage_spill","paper_scatter","cart_tipped","trash_pile"][i%4];
      place(12+rnd()*34,edge-4+rnd()*17,rnd()*180,"apocalypse_debris",{ piece },1,4+rnd()*7,false);
    }
  }
  return vehicles;
}

export function junctionIncidents(writer, layout, streets, disaster) {
  if (!streets?.inRoad || !disaster.density.traffic) return 0;
  const budget = Math.floor(176 * disaster.density.traffic), used = [], hubsUsed = new Set();
  let count = 0;
  for (const source of approaches(streets.junctions ?? [], layout.lots, disaster.seed)) {
    if (budget - count < 6) break;
    if (used.some(p => distance(p,source.at) < 125)) continue;
    const hub = hubsUsed.has(source.hub) ? null : source.hub;
    const site = { ...source, ...frame(source), hub, tail: 0, rnd: mulberry32(source.key), road: streets.inRoad };
    writer.begin(hub ? "evac" : "pileup", site.at, { junction: true });
    const n = queue(site, writer.addIncident, budget-count-(hub ? 2 : 0), disaster.density);
    if (!n) continue;
    count += n;
    used.push(site.at);
    roadside(site, writer.addIncident, disaster.density);
    if (hub) {
      hubsUsed.add(hub);
      count += evacuation(site, writer.addIncident, disaster.density);
    }
  }
  return count;
}
