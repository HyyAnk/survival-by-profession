import { hash32, mulberry32 } from "../../atlas/kit/kit.mjs";
import { siteHour } from "./city-disaster-clock.js";

export function buildingSeed(pl, d, city) {
  return hash32(`bld:${d.world}:${city}:${pl.lot ?? ""}:${pl.m}:${pl.p?.seed ?? ""}:${pl.at}:${d.seed}`);
}

const eligible = pl => !pl.prop && !pl.bridge && !pl.submerged && !pl.obsoleteFrontage &&
  pl.m !== "pocket_park" && pl.m !== "parking_lot";
const cell = 72;
const key = (i,j) => i + "," + j;

// The catalogue depends only on fixed building identities. A render samples the front
// directly, so a late episode never needs a previous frame or a mutable flood fill.
function fireSites(layout, d, regionAt, [ox,oz]) {
  const sites = new Map();
  function add(at, start, radius, scripted) {
    if (start > d.elapsedHours) return;
    const id = key(Math.floor(at[0]/cell), Math.floor(at[1]/cell));
    if (!sites.has(id)) sites.set(id, []);
    sites.get(id).push({ at, start, radius, scripted });
  }
  for (const h of d.hotspots) if (h.kind === "burn") {
    add([h.at[0]+ox,h.at[1]+oz], siteHour(h), 62, true);
  }
  for (const pl of layout.place) {
    if (!eligible(pl)) continue;
    const rnd = mulberry32(hash32("ignition:" + buildingSeed(pl,d,layout.city)));
    const zone = regionAt(pl.at);
    const rate = { industrial: .095, commercial: .078, residential: .032, rural: .015 }[zone.zone] ?? .065;
    if (rnd() >= rate * d.density.damage) continue;
    const start = zone.onset + (1.5 + rnd()**2 * 336) / zone.speed;
    add(pl.at, start, 36 + 30*rnd(), false);
  }
  return sites;
}

function exposure(sites, [x,z], local, elapsed, seed) {
  const i = Math.floor(x/cell), j = Math.floor(z/cell);
  let start = Infinity, collapse = Infinity;
  const resistance = mulberry32(hash32("structure:" + seed))();
  for (let a = i-1; a <= i+1; a++) for (let b = j-1; b <= j+1; b++) {
    for (const site of sites.get(key(a,b)) ?? []) {
      const distance = Math.hypot(site.at[0]-x, site.at[1]-z);
      if (distance >= site.radius) continue;
      const near = site.scripted && distance < 42;
      const arrival = near ? site.start : Math.max(local.onset,site.start) + distance/(4.5*local.speed);
      if (arrival > elapsed) continue;
      start = Math.min(start, arrival);
      if (site.scripted && distance < 22) collapse = Math.min(collapse, site.start+3);
      else if (distance/site.radius + resistance*.62 < .91) {
        collapse = Math.min(collapse, arrival + (4 + 16*resistance)/local.speed);
      }
    }
  }
  if (!Number.isFinite(start)) return null;
  const age = elapsed - start;
  const lifetime = 11 + 22*resistance;
  return { start, age, lifetime, active: age < lifetime, collapsed: elapsed >= collapse };
}

export function structureHistory(layout, disaster, regionAt, origin) {
  const levels = new Map(), fires = new Map();
  if (!disaster?.day || !disaster.density.damage) return { levels, fires };
  const sites = fireSites(layout, disaster, regionAt, origin);
  layout.place.forEach((pl, idx) => {
    if (!eligible(pl)) return;
    const local = regionAt(pl.at), seed = buildingSeed(pl, disaster, layout.city);
    const rank = seed / 4294967296;
    const severity = local.damage * disaster.density.damage;
    let level = 0;
    if (rank < severity * .13 && local.hours >= 3) level = 3;
    else if (rank < severity * .52) level = 2;
    else if (rank < (.38 * local.disruption + .60 * local.damage) * disaster.density.damage) level = 1;
    const fire = exposure(sites, pl.at, local, disaster.elapsedHours, seed);
    if (fire) {
      fires.set(idx, fire);
      level = Math.max(level, fire.collapsed ? 3 : 2);
    }
    if (level) levels.set(idx, level);
  });
  return { levels, fires };
}

export function damageHistory(...args) {
  return structureHistory(...args).levels;
}

// The six authored slots retain priority. Cluster active neighbours around the
// tallest visible source, independent of camera position and tile streaming.
export function smokeSources(layout, d, fires, [ox,oz], surfaceAt, omitted, limit = 6) {
  const sources = [];
  function add(x,z,height,w,priority) {
    const ground = surfaceAt(x,z);
    sources.push({ x, y: (Number.isFinite(ground) ? ground : 0) + height, z, w, priority });
  }
  for (const h of d.hotspots) if (h.kind === "burn" && sources.length < Math.min(6,limit)) {
    add(h.at[0]+ox, h.at[1]+oz, 4, Math.max(1.8,(h.radius || 20)*.14), true);
  }
  const candidates = [];
  for (const [idx, fire] of fires) {
    const pl = layout.place[idx];
    if (!fire.active || omitted(pl,idx)) continue;
    const [x,z] = pl.at, floors = pl.p?.floors ?? 2;
    const height = Math.max(5, floors*3.25*(fire.collapsed ? .64 : 1));
    const strength = Math.min(1,(fire.age ?? 4)/2+.38);
    candidates.push({ x, z, height, strength });
  }
  candidates.sort((a,b) => b.height-a.height || a.x-b.x || a.z-b.z);
  for (const { x,z,height,strength } of candidates) {
    const neighbour = sources.find(p => Math.hypot(p.x-x,p.z-z) < 60);
    if (neighbour) {
      if (!neighbour.priority) neighbour.w = Math.min(6.4,neighbour.w+.42*strength);
    } else if (sources.length < limit) {
      add(x,z,height, (2.35+Math.min(2.6,height/36))*(.7+.3*strength), false);
    }
  }
  return sources;
}
