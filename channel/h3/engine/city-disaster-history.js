import { hash32, mulberry32 } from "../../atlas/kit/kit.mjs";
import { createRegions, incidentHour, departureHour } from "./city-disaster-regions.js";
import { damageHour } from "./city-disaster-clock.js";
import { planDisasterSites } from "./city-disaster-sites.js";

// The same quantile is used at each age. An existing wreck can burn, never heal.
function vehicleState(pl, event, age, roll) {
  if (event.kind === "checkpoint" && !event.authored) {
    return age >= 48 && roll < .5 ? "burnt" : "wrecked";
  }
  if (pl.p.state) return pl.p.state;
  if (pl.m === "bus" && roll < .16) return "overturned";
  const wreck = .58 - .34 * Math.min(1, age / 120) - .08 * Math.min(1, age / 720);
  const fire = .94 - .22 * Math.min(1, age / 72) - .18 * Math.min(1, age / 336);
  return roll < wreck ? "abandoned" : roll < fire ? "wrecked" : "burnt";
}

function atAge(pl, event, age) {
  if (pl.prop && pl.m !== "apocalypse_remains") return pl;
  const seed = hash32("condition:" + pl.memberId);
  const roll = event.junction ? mulberry32(seed)() : seed / 4294967296;
  const p = { ...pl.p };
  if (!pl.prop) p.state = vehicleState(pl, event, age, roll);
  else if (age >= 18 * 24 || (age >= 10 * 24 && roll >= 0.35)) p.piece = "skeleton_clean";
  return { ...pl, p };
}

function overlaps(clear, [x, z], pad) {
  return clear.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r + pad);
}

function masked(event, clear) {
  if (!clear.length || event.authored) return false;
  const cluster = event.junction || event.kind === "checkpoint" || event.kind === "pileup";
  if (overlaps(clear, event.at, cluster ? 4 : 1)) return true;
  // Do not leave detached luggage, a skid mark or a body when staging removes a crash.
  return event.members.some(({ placement: p }) => {
    const pad = p.m === "bus" ? 6.7 : p.m === "truck" ? 5 : p.solid ? 3.7 : p.incidentRole ? 2 : 1;
    return overlaps(clear, p.at, pad);
  });
}

export function generateDisasterPlacements(options) {
  const { disaster, clear = [], buildingDamage = new Map() } = options;
  const skipIdx = new Set(), items = [];
  const stats = { replacedCars: 0, burntTrees: 0, checkpoints: 0, pileups: 0, vehicles: 0, debris: 0, remains: 0 };
  if (!disaster || disaster.day <= 0) return { skipIdx, items, stats };

  Object.assign(stats, { junctions: 0, evacuations: 0, queued: 0, assembly: 0, fallenLamps: 0, burstHydrants: 0, damagedFurniture: 0, lootedShops: 0 });
  const { events, parking } = planDisasterSites(options);
  const regionAt = options.regionAt ?? createRegions(options.layout, disaster);
  // A parked car either departs or becomes a wreck. Keep its original mesh until
  // the replacement actually appears, including when a scene masks that incident.
  const replacements = new Set(events.filter(e => e.kind === "parked").map(e => e.replaces));
  for (const { pl, idx } of parking) {
    if (!replacements.has(idx) && !overlaps(clear, pl.at, 1) && disaster.elapsedHours >= departureHour(pl.at, regionAt(pl.at))) skipIdx.add(idx);
  }
  for (const event of events) {
    const source = event.kind === "fixture" ? event.replaces : event.building;
    if (source != null && options.isOmittedPlace?.(options.layout.place[source], source)) continue;
    const region = regionAt(event.at);
    const start = incidentHour(event, region, disaster);
    if (start > disaster.elapsedHours || masked(event, clear)) continue;
    if (disaster.manualDecay && event.minDecay > disaster.decay) continue;
    const damage = buildingDamage.get(event.building) ?? 0;
    const before = items.length, assembly = stats.assembly;
    for (const { placement, minDecay, minDamage, delay = 0, role } of event.members) {
      if (minDamage > damage || (disaster.manualDecay && minDecay > disaster.decay)) continue;
      const arrival = start + delay / region.speed;
      const due = !disaster.manualDecay && minDecay > 0 && !event.authored
        ? Math.max(arrival, region.onset + damageHour(minDecay) / region.speed) : arrival;
      if (due > disaster.elapsedHours) continue;
      const pl = atAge(placement, event, disaster.elapsedHours - due);
      if (role === "queue") stats.queued++;
      if (role === "assembly") stats.assembly++;
      items.push(pl);
      if (!pl.prop) stats.vehicles++;
      else if (pl.m === "apocalypse_remains") stats.remains++;
      else stats.debris++;
    }
    if (before === items.length) continue;
    if (event.replaces != null) skipIdx.add(event.replaces);
    if (event.kind === "fixture") {
      const piece = items[before].p.piece;
      if (piece === "fallen_pole") stats.fallenLamps++;
      else if (piece === "broken_hydrant") stats.burstHydrants++;
      else stats.damagedFurniture++;
    }
    if (event.shop && damage >= 1 && items.slice(before).some(p => ["glass_spill","looted_shelf","cart_tipped"].includes(p.p.piece))) stats.lootedShops++;
    if (event.kind === "tree") stats.burntTrees++;
    if (event.kind === "parked") stats.replacedCars++;
    if (event.kind === "checkpoint") stats.checkpoints++;
    if (event.junction) stats.junctions++;
    if (event.kind === "evac" && (event.authored || stats.assembly > assembly)) stats.evacuations++;
    if (event.kind === "pileup" || event.kind === "evac") stats.pileups++;
  }
  return { skipIdx, items, stats };
}
