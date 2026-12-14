import { hash32, mulberry32 } from "../../atlas/kit/kit.mjs";
import { damageAt, disruptionAt, damageHour, disruptionHour, siteHour } from "./city-disaster-clock.js";

// [onset delay in hours, local clock speed]. Different uses of land, same weather.
const profiles = new Map([
  ["downtown", [0, 1]], ["commercial", [1, .96]], ["industrial", [3, .88]],
  ["residential", [7, .76]], ["rural", [15, .62]], ["park", [9, .7]],
  ["transit", [0, 1.1]], ["hospital", [0, 1.1]], ["port", [2, .9]],
]);
const random = key => mulberry32(hash32(key))();
const cell = 150;

function landUses(lots) {
  return (lots ?? []).filter(lot => lot.poly?.length).map(lot => {
    const n = lot.poly.length;
    const x = lot.poly.reduce((s, p) => s + p[0], 0) / n;
    const z = lot.poly.reduce((s, p) => s + p[1], 0) / n;
    const zone = /hospital|clinic/.test(lot.what) ? "hospital"
      : /rail_station|bus_station|airport|terminal/.test(lot.what) ? "transit" : lot.zone;
    return { x, z, zone };
  });
}

// One deterministic sample per neighbourhood, evaluated at load, outside the render loop.
export function createRegions(layout, disaster) {
  const lots = landUses(layout.lots), cache = new Map();
  const [ox, oz] = (layout.frame?.origin_km ?? [0, 0]).map(v => Math.round(v * 1000));
  return ([x, z]) => {
    const i = Math.floor((x + ox) / cell), j = Math.floor((z + oz) / cell);
    const id = i + "," + j;
    if (cache.has(id)) return cache.get(id);
    const cx = (i + .5) * cell - ox, cz = (j + .5) * cell - oz;
    let zone = "mixed", best = Infinity;
    for (const lot of lots) {
      const d = (lot.x - cx) ** 2 + (lot.z - cz) ** 2;
      if (d < best) { best = d; zone = lot.zone ?? "mixed"; }
    }
    const region = regionSample(disaster, layout.city, id, zone);
    cache.set(id, region);
    return region;
  };
}

// Distant lots already have a zone. They share this clock without a nearest-lot scan.
export function regionSample(disaster, city, id, zone) {
  const key = [disaster.world, city, disaster.seed, id].join(":");
  const [delay, speed] = profiles.get(zone) ?? [2, .9];
  const onset = delay + random("delay:" + key) * 1.5;
  const hours = Math.max(0, (disaster.elapsedHours - onset) * speed);
  const outage = Math.min(72, onset + (6 + 40 * random("grid:" + key)) / speed);
  return { id, zone, hours, onset, speed, disruption: disruptionAt(hours),
    damage: damageAt(hours), outage, powered: disaster.regionalPower
      ? disaster.elapsedHours < outage : disaster.blackout !== true };
}

// Activation is independent of the order in which episodes are rendered.
export function incidentHour(event, region, disaster) {
  if (event.authored) return siteHour(event);
  const roll = random("start:" + event.id);
  if (event.junction) {
    const start = event.kind === "evac" ? 1.3 + 3.5 * roll : .25 + 9 * roll;
    return region.onset + start / region.speed;
  }
  let start;
  switch (event.kind) {
    case "pileup": start = disruptionHour(.005 + .83 * roll); break;
    case "parked": start = disruptionHour(.03 + .88 * roll); break;
    case "checkpoint": start = 4 + disruptionHour(.08 + .78 * roll); break;
    case "tree": start = damageHour(.08 + .88 * roll); break;
    case "infra": start = damageHour(.025 + .85 * roll); break;
    case "fixture": start = event.nearby ? .8 + 10*roll : damageHour(.02 + .78*roll); break;
    case "storefront": start = event.nearby ? 1.5 + 9*roll : disruptionHour(.025 + .79*roll); break;
    default: start = disruptionHour(.04 + .91 * roll);
  }
  if (!disaster.manualDecay) start = Math.max(start, damageHour(event.minDecay ?? 0));
  return region.onset + start / region.speed;
}

export function departureHour(at, region) {
  return region.onset + disruptionHour(.04 + .85 * random("parking:" + region.id + ":" + at)) / region.speed;
}
