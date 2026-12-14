import { hash32, mulberry32 } from "../../atlas/kit/kit.mjs";

import { createIncidentSpace } from "./city-incident-space.js";

const CELL = 8;

// Reserve each solid footprint once. Day, stage exclusions and damage are replay inputs,
// so a late event can never displace an earlier wreck or advance the layout RNG.
export function createSiteWriter({ layout, world, seed, density, inWater, streets }) {
  const [W, D] = layout.size_m || [1600, 1100];
  const inBounds = (x, z) => Math.abs(x) < W * 0.68 && Math.abs(z) < D * 0.68;

  // Spatial grid of solid obstacles so wrecks never clip into buildings or each other
  const occ = new Map();
  const addOcc = (x, z, r) => {
    const gx = Math.floor(x / CELL), gz = Math.floor(z / CELL);
    for (let i = gx - 1; i <= gx + 1; i++) for (let j = gz - 1; j <= gz + 1; j++) {
      const k = `${i},${j}`; if (!occ.has(k)) occ.set(k, []); occ.get(k).push([x, z, r]);
    }
  };
  const freeAt = (x, z, r) => {
    const gx = Math.floor(x / CELL), gz = Math.floor(z / CELL);
    for (let i = gx - 1; i <= gx + 1; i++) for (let j = gz - 1; j <= gz + 1; j++) {
      for (const [ox, oz, or] of occ.get(`${i},${j}`) || []) if (Math.hypot(x - ox, z - oz) < r + or) return false;
    }
    return true;
  };

  // Seed occupancy with buildings (approximate footprints from layout.place + massing)
  for (const pl of layout.place) {
    if (pl.prop || pl.bridge) continue;
    const bw = pl.p?.w ?? 12, bd = pl.p?.d ?? 12;
    addOcc(pl.at[0], pl.at[1], Math.min(bw, bd) * 0.42);
  }
  for (const ms of layout.mass || []) {
    let cx = 0, cz = 0; for (const p of ms.poly) { cx += p[0]; cz += p[1]; }
    cx /= ms.poly.length; cz /= ms.poly.length;
    let mr = 0; for (const p of ms.poly) mr = Math.max(mr, Math.hypot(p[0] - cx, p[1] - cz));
    addOcc(cx, cz, mr * 0.65);
  }

  let space;
  const namespace = `${world}:${layout.city ?? ""}:${layout.frame?.origin_km ?? ""}:${seed}`;
  let random = mulberry32(hash32(namespace));
  const rnd = () => random();
  const pick = arr => arr[Math.floor(rnd() * arr.length)];
  const events = [], occurrences = new Map();
  let event, nextIdx = Math.max(200000, layout.place.length);
  function begin(kind, at, options = {}) {
    const key = `${namespace}:${options.authored ? "story" : "auto"}:${kind}:${at}`;
    const occurrence = occurrences.get(key) ?? 0;
    occurrences.set(key, occurrence + 1);
    event = { id: `${key}:${occurrence}`, kind, at, ...options, members: [] };
    // Story sites are appended after all automatic sites and have independent streams.
    if (options.authored) random = mulberry32(hash32(event.id));
  }

  function record(m, p, x, z, rot, prop, solid, gate = {}) {
    if (!event.members.length) events.push(event);
    const memberId = `${event.id}/${event.members.length}`;
    const placement = {
      eventId: event.id, memberId, idx: nextIdx++, m, p: { ...p, seed: hash32(memberId) % 99999 + 1 },
      at: [+x.toFixed(2), +z.toFixed(2)], rot: +rot.toFixed(1), prop, solid, disaster: true,
    };
    if (gate.role) placement.incidentRole = gate.role;
    event.members.push({ placement, ...gate });
    return true;
  }

  const pickCivicVehicle = () => {
    const r = rnd();
    if (r < 0.66) return { m: "car", variant: pick(["sedan", "hatchback", "estate", "coupe", "suv", "police"]) };
    if (r < 0.82) return { m: "pickup", variant: pick(["crew_cab", "single_cab", "old"]) };
    if (r < 0.94) return { m: "van", variant: pick(["panel", "minivan", "ambulance"]) };
    if (r < 0.98) return { m: "bus", variant: pick(["city", "school", "minibus"]) };
    return { m: "truck", variant: pick(["box", "flatbed", "tow"]) };
  };
  function addVeh(x, z, rot, spec, state = null, radius) {
    if (!inBounds(x, z) || inWater(x, z)) return false;
    const large = ["bus", "truck", "emergency", "military"].includes(spec.m);
    const rad = radius ?? (large ? 3.0 : 1.85);
    if (space?.blocked([x, z], rot, spec.m, rad) || !freeAt(x, z, rad)) return false;
    addOcc(x, z, rad);
    return record(spec.m, { variant: spec.variant, state, lights_on: false }, x, z, rot, false, true);
  }

  function addProp(m, piece, x, z, rot, { solid = false, rad = 0.8, extra, ...gate } = {}) {
    if (!inBounds(x, z) || inWater(x, z)) return false;
    if (solid && (space?.blocked([x, z], rot, m, rad) || !freeAt(x, z, rad))) return false;
    if (solid) addOcc(x, z, rad);
    return record(m, { piece, ...extra }, x, z, rot, true, solid, gate);
  }

  function addBody(x, z, rot, pose = "prone", minDamage = 0) {
    const minDecay = threshold(rnd(), density.bodies, 0.45, 0.55);
    if (minDecay > 1) return false;
    return addProp("apocalypse_remains", "corpse_slump", x, z, rot, { extra: { pose }, minDecay, minDamage });
  }
  function addIncident({ at, rot, m, p, role, delay = 0, surface, pad = 1, solid = true }) {
    space ??= createIncidentSpace(layout, streets, (x, z) => inBounds(x, z) && !inWater(x, z));
    const [x, z] = at.map(v => +v.toFixed(2));
    const angle = +rot.toFixed(1);
    if (!freeAt(x, z, pad) || !space.reserve([x, z], angle, m, pad, surface)) return false;
    const prop = !!p.piece;
    return record(m, prop ? p : { ...p, lights_on: false }, x, z, angle, prop, solid, { role, delay });
  }
  // Use the same reserved footprints as the queues, including currently hidden members.
  function streetProp({ at, rot, piece, variant, half, source, solid = false, delay = 0, minDamage = 0 }) {
    space ??= createIncidentSpace(layout, streets, (x,z) => inBounds(x,z) && !inWater(x,z));
    const dryWalk = (x,z) => !streets?.inRoad?.(x,z);
    const surface = source ? () => true : dryWalk;
    const pos = at.map(v => +v.toFixed(2)), angle = +rot.toFixed(1);
    if (!freeAt(...pos, Math.min(...half)) || !space.reserve(pos, angle, null, half, surface, source)) return false;
    const model = ["looted_shelf","fallen_pole","broken_hydrant"].includes(piece) ? "apocalypse_infra" : "apocalypse_debris";
    return record(model, { piece, ...(variant ? { variant } : {}) }, ...pos, angle, true, solid, { delay, minDamage });
  }
  return { events, begin, rnd, pick, pickCivicVehicle, addVeh, addProp, addBody, addIncident, streetProp };
}

// Invert the existing probability density * (base + decay * slope) once per site.
export function threshold(roll, density, base, slope) {
  return density > 0 ? Math.max(0, (roll / density - base) / slope) : Infinity;
}
