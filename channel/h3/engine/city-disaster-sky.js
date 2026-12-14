import { hash32, mulberry32 } from "../../atlas/kit/kit.mjs";
import { regionSample } from "./city-disaster-regions.js";

// Outside the detailed layout only massing lots exist. Sample the same 150 m
// electrical grid as D2, using the closest mapped lot in each occupied cell.
export function distantDisaster(tiles, layout, d, surfaceAt, wet, localRegion) {
  if (!d?.day || (!d.regionalPower && !d.density.damage)) return null;
  const [ox,oz] = (layout.frame?.origin_km ?? [0,0]).map(v => Math.round(v*1000));
  const [width,depth] = layout.size_m;
  const districts = new Map(), smoke = [];
  const key = (i,j) => i*65536+j;
  function district(x,z) {
    const i = Math.floor((x+ox)/150), j = Math.floor((z+oz)/150);
    const id = key(i,j);
    let cell = districts.get(id);
    if (!cell) {
      const cx = (i+.5)*150-ox, cz = (j+.5)*150-oz;
      cell = { id: i+","+j, cx, cz, best: Infinity, zone: "mixed" };
      districts.set(id,cell);
    }
    return cell;
  }
  function sample(cell) {
    if (cell.region) return cell.region;
    const { cx,cz,id,zone } = cell;
    cell.region = localRegion && Math.abs(cx) <= width/2 && Math.abs(cz) <= depth/2
      ? localRegion([cx,cz]) : regionSample(d,layout.city,id,zone);
    return cell.region;
  }
  for (const t of tiles.values()) for (const lot of t.lots) {
    const [x,z] = lot.c, cell = district(x,z);
    const dist = (cell.cx-x)**2+(cell.cz-z)**2;
    if (dist < cell.best) { cell.best = dist; cell.zone = lot.zone; }
  }
  const candidates = [];
  let burned = 0, dark = 0;
  for (const t of tiles.values()) for (const lot of t.lots) {
    const [x,z] = lot.c, region = sample(district(x,z));
    lot.outage = !region.powered;
    if (lot.outage) dark++;
    if (!d.density.damage || lot.open || (Math.abs(x) < width/2 && Math.abs(z) < depth/2)) continue;
    const rnd = mulberry32(hash32(`far-fire:${d.world}:${d.seed}:${lot.city}:${lot.seed}:${x}:${z}`));
    const risk = { industrial: .23, commercial: .17, downtown: .16, port: .19, residential: .055 }[lot.zone] ?? .09;
    if (rnd() >= risk*d.density.damage) continue;
    const age = region.hours - (1.5 + rnd()**2*336);
    if (age < 0 || wet(x,z)) continue;
    lot.scorch = .43 + rnd()*.33;
    burned++;
    if (age >= 11+22*rnd() || x*x+z*z > 9000**2) continue;
    candidates.push({ x, z, w: 3.3+2.5*rnd(), y: surfaceAt(x,z)+9, distance: x*x+z*z });
  }
  // One distant column per district group keeps a panoramic shot legible.
  for (const p of candidates.sort((a,b) => a.distance-b.distance)) {
    if (smoke.some(q => (p.x-q.x)**2+(p.z-q.z)**2 < 390**2)) continue;
    smoke.push(p);
    if (smoke.length === 16) break;
  }
  const powerAt = d.regionalPower ? (x,z) => sample(district(x,z)).powered : null;
  return { powerAt, smoke, burned, dark };
}

// Low smoke remains over an affected district after the last windows cool.
// No new fires are inferred from damage alone. Weight decays to zero in 30 hours.
export function districtHaze(layout, fires, surfaceAt, omitted) {
  const cells = new Map();
  for (const [idx,fire] of fires) {
    const pl = layout.place[idx];
    const weight = 1-Math.max(0,fire.age-fire.lifetime)/30;
    if (!(weight > 0) || omitted(pl,idx)) continue;
    const [x,z] = pl.at;
    const key = Math.floor(x/260)+","+Math.floor(z/260);
    const cell = cells.get(key) ?? { x: 0, z: 0, weight: 0 };
    cell.x += x*weight;
    cell.z += z*weight;
    cell.weight += weight;
    cells.set(key,cell);
  }
  return [...cells.values()].sort((a,b) => b.weight-a.weight).slice(0,12).map(cell => {
    const x = cell.x/cell.weight, z = cell.z/cell.weight;
    return { x, z, y: (surfaceAt(x,z) || 0)+45, w: Math.min(1,cell.weight/6) };
  });
}
