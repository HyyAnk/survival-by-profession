/**
 * H3 World Disaster Layer (docs/world-disaster.md):
 * - D1: pure config resolver (`resolveDisaster`) & validator (`validateDisasterSpec`) — Node + Browser.
 * - D4: contextual disaster cluster generator (`generateDisasterPlacements`) — evacuation pile-ups,
 *       overrun checkpoints, looted storefronts, street debris, downed poles, burnt trees, and clean remains.
 */
import { hash32, mulberry32 } from "../../atlas/kit/kit.mjs";
import { junctionModes } from "./junctions/state.js";
import { traceErrors } from "./city-trace-state.js";

const VALID_WORLDS = new Set(["W01"]) // zombie world only (owner 2026-12-10);
const VALID_HOTSPOTS = new Set(["pileup", "checkpoint", "burn", "looting", "evac"]);

const clamp01 = (v) => Math.min(1, Math.max(0, v));

/**
 * Resolve `world.city.disaster` into normalized parameters, or `null` when inactive / day <= 0.
 * Pure & deterministic — runs in both Node (validate) and browser (city.js, director.js).
 */
export function resolveDisaster(spec) {
  if (!spec || typeof spec !== "object") return null;
  const world = spec.world || "W01";
  const day = Math.max(0, Number(spec.day ?? 0));
  if (!spec.junction && day <= 0 && spec.decay == null && spec.blackout !== true && spec.blackout !== "partial") return null;

  let autoDecay = 0;
  if (day > 0) {
    if (day <= 7) autoDecay = 0.12 + (day / 7) * 0.33;
    else if (day <= 20) autoDecay = 0.45 + ((day - 7) / 13) * 0.30;
    else autoDecay = 0.75 + Math.min(1, (day - 20) / 25) * 0.25;
  }
  const decay = clamp01(spec.decay != null ? Number(spec.decay) : autoDecay);
  const weeds = clamp01(spec.weeds != null ? Number(spec.weeds) : (day < 8 ? 0 : (day - 8) / 32));
  const blackout = spec.blackout ?? (day >= 2 || spec.junction === "abandoned" || spec.junction === "blackout");
  const seed = Number.isFinite(Number(spec.seed)) ? (Number(spec.seed) | 0) : 7;

  const d = spec.density || {};
  const density = {
    traffic: clamp01(d.traffic ?? 1),
    debris: clamp01(d.debris ?? 1),
    damage: clamp01(d.damage ?? 1),
    bodies: clamp01(d.bodies ?? 1),
  };
  const fxSpec = spec.fx || {};
  const fx = {
    smokePlumes: fxSpec.smokePlumes ?? (day >= 1),
    windDebris: fxSpec.windDebris ?? (day >= 2),
    sparks: fxSpec.sparks ?? (day >= 1 && day <= 21),
    emergencyLights: fxSpec.emergencyLights ?? (day >= 1 && day <= 14),
  };

  return {
    world,
    day,
    seed,
    // Cosmetic only. Never feed this switch into D2 damage, D4 placement or the FX stream.
    aging: spec.aging !== false,
    traces: spec.traces !== false,
    ...(spec.junction ? { junction: spec.junction } : {}),
    surfaceEvents: Array.isArray(spec.surfaceEvents) ? spec.surfaceEvents : [],
    decay,
    weeds,
    blackout,
    density,
    hotspots: Array.isArray(spec.hotspots) ? spec.hotspots : [],
    fx,
  };
}

/** Validate `world.city.disaster` in pipeline/h3/validate.mjs → { errors, warnings }. */
export function validateDisasterSpec(spec, where = "world.city.disaster") {
  const errors = [];
  const warnings = [];
  if (spec == null) return { errors, warnings };
  if (typeof spec !== "object" || Array.isArray(spec)) {
    return { errors: [`${where} must be an object`], warnings };
  }
  errors.push(...traceErrors(spec, where));
  if (spec.junction != null && !junctionModes.includes(spec.junction)) errors.push(where + ".junction must be one of " + junctionModes.join(", "));
  if (spec.aging !== undefined && typeof spec.aging !== "boolean") {
    errors.push(`${where}.aging must be boolean`);
  }
  if (spec.world != null && !VALID_WORLDS.has(spec.world)) {
    warnings.push(`${where}.world "${spec.world}" is not a standard world (${[...VALID_WORLDS].join(", ")})`);
  }
  if (spec.day != null && (typeof spec.day !== "number" || !Number.isFinite(spec.day) || spec.day < 0)) {
    errors.push(`${where}.day must be a number >= 0`);
  }
  if (spec.decay != null && (typeof spec.decay !== "number" || spec.decay < 0 || spec.decay > 1)) {
    errors.push(`${where}.decay must be a number in 0..1`);
  }
  if (spec.weeds != null && (typeof spec.weeds !== "number" || spec.weeds < 0 || spec.weeds > 1)) {
    errors.push(`${where}.weeds must be a number in 0..1`);
  }
  if (spec.blackout != null && typeof spec.blackout !== "boolean" && spec.blackout !== "partial") {
    errors.push(`${where}.blackout must be boolean or "partial"`);
  }
  if (spec.seed != null && (typeof spec.seed !== "number" || !Number.isFinite(spec.seed))) {
    errors.push(`${where}.seed must be a finite number`);
  }
  if (spec.density != null) {
    if (typeof spec.density !== "object" || Array.isArray(spec.density)) {
      errors.push(`${where}.density must be an object`);
    } else {
      for (const k of ["traffic", "debris", "damage", "bodies"]) {
        const v = spec.density[k];
        if (v != null && (typeof v !== "number" || v < 0 || v > 1)) {
          errors.push(`${where}.density.${k} must be a number in 0..1`);
        }
      }
    }
  }
  if (spec.hotspots != null) {
    if (!Array.isArray(spec.hotspots)) {
      errors.push(`${where}.hotspots must be an array`);
    } else {
      spec.hotspots.forEach((h, i) => {
        if (!h || typeof h !== "object") { errors.push(`${where}.hotspots[${i}] must be an object`); return; }
        if (!VALID_HOTSPOTS.has(h.kind)) errors.push(`${where}.hotspots[${i}].kind "${h.kind}" invalid`);
        if (!Array.isArray(h.at) || h.at.length !== 2 || !h.at.every((n) => typeof n === "number" && Number.isFinite(n))) {
          errors.push(`${where}.hotspots[${i}].at must be [x, z] in metres`);
        }
      });
    }
  }
  return { errors, warnings };
}

// ---------- D4: Contextual Disaster Cluster Generator ----------

const CELL = 8;
const degOf = (dx, dz) => (Math.atan2(dx, dz) * 180) / Math.PI;
const rotXZ = (x, z, deg) => {
  const th = (deg * Math.PI) / 180, c = Math.cos(th), s = Math.sin(th);
  return [x * c + z * s, -x * s + z * c];
};

/**
 * Generate contextual disaster vehicles, checkpoints, debris, downed poles, burnt trees, and clean remains.
 * All coordinates are in layout metres. Deterministic from `disaster.seed`.
 */
export function generateDisasterPlacements({ layout, streets, waterAt = () => null, onDeck = () => false, disaster, clear = [], origin = [0, 0], buildingDamage = new Map() }) {
  const skipIdx = new Set();
  const items = [];
  const stats = { replacedCars: 0, burntTrees: 0, checkpoints: 0, pileups: 0, vehicles: 0, debris: 0, remains: 0 };
  if (!disaster || disaster.day <= 0) return { skipIdx, items, stats };

  const rnd = mulberry32(hash32(`dis:${disaster.seed}:${disaster.world}:${Math.round(disaster.day)}`));
  const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
  const { day, decay, density } = disaster;

  const inClear = (x, z, pad = 0) => clear.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r + pad);
  const inWater = (x, z) => !!waterAt(x, z) && !onDeck(x, z);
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

  let nextIdx = 200000;
  const pickVehicleState = (allowOverturned = false) => {
    const r = rnd();
    if (allowOverturned && day >= 4 && r < 0.22) return "overturned";
    if (day <= 3) return r < 0.52 ? "abandoned" : r < 0.88 ? "wrecked" : "burnt";
    if (day <= 14) return r < 0.34 ? "abandoned" : r < 0.72 ? "wrecked" : "burnt";
    return r < 0.16 ? "abandoned" : r < 0.54 ? "wrecked" : "burnt";
  };
  const pickCivicVehicle = () => {
    const r = rnd();
    if (r < 0.66) return { m: "car", variant: pick(["sedan", "hatchback", "estate", "coupe", "suv", "police"]) };
    if (r < 0.82) return { m: "pickup", variant: pick(["crew_cab", "single_cab", "old"]) };
    if (r < 0.94) return { m: "van", variant: pick(["panel", "minivan", "ambulance"]) };
    if (r < 0.98) return { m: "bus", variant: pick(["city", "school", "minibus"]) };
    return { m: "truck", variant: pick(["box", "flatbed", "tow"]) };
  };
  const addVeh = (x, z, rot, spec, forceState = null, ignoreClear = false, radOverride = null) => {
    if (!inBounds(x, z) || inWater(x, z)) return false;
    if (!ignoreClear && inClear(x, z, 2.0)) return false;
    const isLarge = spec.m === "bus" || spec.m === "truck" || spec.m === "emergency" || spec.m === "military";
    const rad = radOverride ?? (isLarge ? 3.0 : 1.85);
    if (!freeAt(x, z, rad)) return false;
    const state = forceState || pickVehicleState(spec.m === "bus");
    addOcc(x, z, rad);
    items.push({
      idx: nextIdx++,
      m: spec.m,
      p: { variant: spec.variant, state, lights_on: false, seed: Math.floor(rnd() * 99999) + 1 },
      at: [+x.toFixed(2), +z.toFixed(2)],
      rot: +rot.toFixed(1),
      prop: false,
      solid: true,
      disaster: true,
    });
    stats.vehicles++;
    return true;
  };
  const addProp = (m, piece, x, z, rot, { solid = false, rad = 0.8, extra = {}, ignoreClear = false } = {}) => {
    if (!inBounds(x, z) || inWater(x, z)) return false;
    if (!ignoreClear && inClear(x, z, 1.0)) return false;
    if (solid && !freeAt(x, z, rad)) return false;
    if (solid) addOcc(x, z, rad);
    items.push({
      idx: nextIdx++,
      m,
      p: { piece, seed: Math.floor(rnd() * 99999) + 1, ...extra },
      at: [+x.toFixed(2), +z.toFixed(2)],
      rot: +rot.toFixed(1),
      prop: true,
      solid,
      disaster: true,
    });
    if (m === "apocalypse_remains") stats.remains++;
    else stats.debris++;
    return true;
  };
  const addBody = (x, z, rot, pose = "prone", ignoreClear = false) => {
    if (rnd() > density.bodies * (0.45 + decay * 0.55)) return false;
    const piece = day <= 10 ? (rnd() < 0.78 ? "corpse_slump" : "skeleton_clean") : (day <= 18 ? (rnd() < 0.35 ? "corpse_slump" : "skeleton_clean") : "skeleton_clean");
    return addProp("apocalypse_remains", piece, x, z, rot, { extra: { pose }, ignoreClear });
  };

  const [ox, oz] = origin;
  const dist2Origin = (p) => Math.hypot(p[0] - ox, p[1] - oz);

  // 1. Suppress neat street_kit parked cars across the city & collect candidates sorted closest-to-origin first
  const carCandidates = [], treeCandidates = [], bldCandidates = [];
  layout.place.forEach((pl, idx) => {
    const [px, pz] = pl.at;
    if (inClear(px, pz, 1.0)) return;
    if (pl.m === "street_kit" && pl.p?.piece === "car" && density.traffic > 0) {
      if (rnd() < 0.90 * density.traffic) {
        skipIdx.add(idx);
        carCandidates.push(pl);
      }
    } else if (pl.m === "street_kit" && pl.p?.piece === "tree" && density.debris > 0) {
      if (rnd() < (0.14 + decay * 0.16) * density.debris) treeCandidates.push({ pl, idx });
    } else if (!pl.prop && !pl.bridge) {
      bldCandidates.push({ pl, idx });
    }
  });
  carCandidates.sort((a, b) => dist2Origin(a.at) - dist2Origin(b.at));
  treeCandidates.sort((a, b) => dist2Origin(a.pl.at) - dist2Origin(b.pl.at));
  bldCandidates.sort((a, b) => dist2Origin(a.pl.at) - dist2Origin(b.pl.at));

  // 2. Overrun Checkpoints at major road intersections (closest to origin first)
  const junctions = [...(streets?.junctions || [])].sort((a, b) => dist2Origin(a.p) - dist2Origin(b.p));
  for (const j of junctions) {
    if (stats.checkpoints >= 32) break;
    if (rnd() > (0.38 + decay * 0.22) * Math.max(density.traffic, density.debris)) continue;
    const major = j.classes.includes("arterial") || j.classes.includes("freeway") || (j.classes.includes("drive") && j.arms.length >= 4);
    if (!major || !j.arms.length) continue;
    const arm = pick(j.arms);
    const [ax, az] = arm.p, [dx, dz] = arm.dir;
    const rot = degOf(-dx, -dz);
    if (inClear(ax, az, 4.0) || inWater(ax, az)) continue;
    if (addProp("apocalypse_infra", "checkpoint_ruin", ax, az, rot, { solid: true, rad: 2.8 })) {
      stats.checkpoints++;
      const [vx, vz] = [ax + dx * 6.4 + (-dz) * (rnd() - 0.5) * 2.0, az + dz * 6.4 + dx * (rnd() - 0.5) * 2.0];
      const veh = rnd() < 0.62
        ? { m: "emergency", variant: pick(["riot_van", "swat", "fire_engine"]) }
        : { m: "military", variant: pick(["humvee", "apc"]) };
      addVeh(vx, vz, rot + (rnd() - 0.5) * 55, veh, day <= 4 ? "wrecked" : pick(["wrecked", "burnt"]));
      addProp("apocalypse_debris", "skid_scorch", ax - dx * 2.8, az - dz * 2.8, rot);
      addBody(ax + dx * 1.4 + (rnd() - 0.5) * 2.0, az + dz * 1.4 + (rnd() - 0.5) * 2.0, rot + 180, "barricade_fall");
    }
  }

  // 3. Evacuation Traffic Pile-ups & road crashes (arterial/drive/freeway/local, sorted nearest to origin first)
  const jPts = junctions.map((j) => j.p);
  const nearJunction = (x, z) => jPts.some((jp) => Math.hypot(x - jp[0], z - jp[1]) < 19);
  let pileupVehs = 0, paperCount = 0;
  const roadSegs = [];
  for (const r of layout.roads || []) {
    if (!["arterial", "drive", "freeway", "local"].includes(r.cls) || r.line.length < 2) continue;
    const cw = Math.max(2.2, r.w / 2 - (r.walk || 0));
    for (let i = 0; i < r.line.length - 1; i++) {
      const p0 = r.line[i], p1 = r.line[i + 1], totalLen = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
      if (totalLen < 8) continue;
      const chunks = Math.max(1, Math.ceil(totalLen / 65));
      for (let k = 0; k < chunks; k++) {
        const t0 = k / chunks, t1 = (k + 1) / chunks;
        const a = [p0[0] + (p1[0] - p0[0]) * t0, p0[1] + (p1[1] - p0[1]) * t0];
        const b = [p0[0] + (p1[0] - p0[0]) * t1, p0[1] + (p1[1] - p0[1]) * t1];
        const len = totalLen / chunks;
        roadSegs.push({ r, a, b, len, cw, d0: dist2Origin([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]) });
      }
    }
  }
  roadSegs.sort((u, v) => u.d0 - v.d0);

  for (const seg of roadSegs) {
    const { r, a, b, len, cw } = seg;
    const ux = (b[0] - a[0]) / len, uz = (b[1] - a[1]) / len, nx = -uz, nz = ux, baseDeg = degOf(ux, uz);
    const isMajor = r.cls !== "local";
    const step = (isMajor ? 58 : 78) / Math.max(0.35, density.traffic);
    let acc = 10 + rnd() * 20;
    while (acc < len) {
      const cx = a[0] + ux * acc, cz = a[1] + uz * acc;
      const prob = (isMajor ? 0.72 : 0.48) * density.traffic;
      if (pileupVehs < 260 && !nearJunction(cx, cz) && !inWater(cx, cz) && !inClear(cx, cz, 4) && rnd() < prob) {
        const nCars = isMajor ? 2 + Math.floor(rnd() * 4) : 1 + Math.floor(rnd() * 3);
        let placedInCluster = 0;
        for (let c = 0; c < nCars; c++) {
          const along = (c - (nCars - 1) / 2) * (4.9 + rnd() * 1.4);
          const across = (rnd() - 0.5) * Math.max(1.8, cw * 1.35);
          const vx = cx + ux * along + nx * across;
          const vz = cz + uz * along + nz * across;
          const vRot = baseDeg + (rnd() < 0.28 ? 180 : 0) + (rnd() - 0.5) * 74;
          const spec = pickCivicVehicle();
          if (addVeh(vx, vz, vRot, spec)) {
            placedInCluster++; pileupVehs++;
            if (c === 0) addProp("apocalypse_debris", "skid_scorch", vx - ux * 2.3, vz - uz * 2.3, vRot);
            if (rnd() < 0.48 * density.debris) {
              const [lx, lz] = rotXZ(1.75, 0.3, vRot);
              addProp("apocalypse_debris", "luggage_spill", vx + lx, vz + lz, rnd() * 360);
            }
            if (c === nCars - 1 && rnd() < 0.55) {
              const [bx, bz] = rotXZ(-1.6, 0.4, vRot);
              addBody(vx + bx, vz + bz, vRot - 90, rnd() < 0.55 ? "crawl_reach" : "prone");
            }
          }
        }
        if (placedInCluster > 0) stats.pileups++;
      }
      if (paperCount < 320 && rnd() < 0.72 * density.debris) {
        const sx = a[0] + ux * (acc + (rnd() - 0.5) * 16) + nx * (rnd() - 0.5) * cw * 1.5;
        const sz = a[1] + uz * (acc + (rnd() - 0.5) * 16) + nz * (rnd() - 0.5) * cw * 1.5;
        if (addProp("apocalypse_debris", "paper_scatter", sx, sz, rnd() * 360)) paperCount++;
      }
      acc += step * (0.7 + rnd() * 0.6);
    }
  }

  // 4. Replace selected parked cars with crooked/abandoned/wrecked/burnt Item Kit vehicles (nearest first)
  for (const pl of carCandidates) {
    if (stats.replacedCars >= 320) break;
    if (rnd() < 0.80) {
      const spec = rnd() < 0.72 ? { m: "car", variant: pick(["sedan", "hatchback", "estate", "suv", "coupe"]) } : pickCivicVehicle();
      const swerve = (rnd() < 0.50 ? (rnd() - 0.5) * 52 : (rnd() - 0.5) * 16);
      const off = (rnd() - 0.5) * 1.5;
      const [ox2, oz2] = rotXZ(0, off, pl.rot);
      if (addVeh(pl.at[0] + ox2, pl.at[1] + oz2, pl.rot + 90 + swerve, spec, null, false, 1.55)) stats.replacedCars++;
    }
  }

  // 5. Burn a share of street trees (separate cap)
  for (const { pl, idx } of treeCandidates) {
    if (stats.burntTrees >= 220) break;
    skipIdx.add(idx);
    if (addProp("apocalypse_infra", "burnt_tree", pl.at[0], pl.at[1], pl.rot)) stats.burntTrees++;
  }

  // 6. Looted Storefronts & Sidewalk Debris outside buildings (nearest first)
  let shopClutter = 0;
  for (const { pl, idx } of bldCandidates) {
    if (shopClutter >= 550) break;
    const isShop = pl.m === "shopfront_walkup" || pl.m === "big_box_store" || pl.m === "gas_station";
    const isBld = isShop || pl.m === "office_midrise" || pl.m === "rowhouse" || pl.m === "detached_house";
    if (!isBld) continue;

    const bd = pl.p?.d ?? 12, bw = pl.p?.w ?? 10;
    const dmg = buildingDamage.get(idx) || 0;
    const [fx, fz] = rotXZ((rnd() - 0.5) * bw * 0.55, bd / 2 + 1.5, pl.rot);
    const wx = pl.at[0] + fx, wz = pl.at[1] + fz;
    if (inWater(wx, wz) || streets?.inRoad(wx, wz)) continue;

    if (dmg >= 1 && isShop && rnd() < 0.62 * density.debris) {
      if (addProp("apocalypse_debris", "glass_spill", wx, wz, pl.rot)) shopClutter++;
    }
    if (isShop && rnd() < 0.42 * density.debris) {
      const [sx, sz] = rotXZ((rnd() - 0.5) * bw * 0.5, bd / 2 + 2.3, pl.rot);
      if (!streets?.inRoad(pl.at[0] + sx, pl.at[1] + sz)) {
        if (addProp(rnd() < 0.5 ? "apocalypse_infra" : "apocalypse_debris", rnd() < 0.5 ? "looted_shelf" : "cart_tipped", pl.at[0] + sx, pl.at[1] + sz, pl.rot + (rnd() - 0.5) * 50, { solid: true, rad: 0.9 })) shopClutter++;
      }
    }
    if (dmg >= 3 && rnd() < 0.7 * density.debris) {
      const [rx, rz] = rotXZ((rnd() - 0.5) * bw * 0.4, bd / 2 + 1.8, pl.rot);
      if (addProp("apocalypse_debris", "rubble_mound", pl.at[0] + rx, pl.at[1] + rz, rnd() * 360, { solid: true, rad: 1.25 })) shopClutter++;
    }
    if (rnd() < (0.28 + decay * 0.25) * density.debris) {
      const [tx, tz] = rotXZ((rnd() - 0.5) * bw * 0.6, bd / 2 + 2.5, pl.rot);
      if (!streets?.inRoad(pl.at[0] + tx, pl.at[1] + tz)) {
        if (addProp("apocalypse_debris", rnd() < 0.45 ? "trash_pile" : "paper_scatter", pl.at[0] + tx, pl.at[1] + tz, rnd() * 360)) shopClutter++;
      }
    }
    if (dmg >= 1 && rnd() < 0.14 * density.bodies) {
      const [bx, bz] = rotXZ((rnd() - 0.5) * bw * 0.5, bd / 2 + 0.95, pl.rot);
      addBody(pl.at[0] + bx, pl.at[1] + bz, pl.rot, "wall_sit");
    }
  }

  // 7. Downed poles & broken hydrants along kerbs
  let infraCount = 0;
  for (const r of layout.roads || []) {
    if (!["arterial", "drive", "local"].includes(r.cls) || r.line.length < 2) continue;
    const cw = Math.max(2.0, r.w / 2 - (r.walk || 0));
    let acc = 30 + rnd() * 45;
    for (let i = 0; i < r.line.length - 1; i++) {
      if (infraCount >= 180) break;
      const a = r.line[i], b = r.line[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
      if (len < 6) continue;
      const ux = dx / len, uz = dz / len, nx = -uz, nz = ux, baseDeg = degOf(ux, uz);
      while (acc < len && infraCount < 180) {
        const side = rnd() < 0.5 ? 1 : -1;
        const kx = a[0] + ux * acc + nx * side * (cw + 0.45);
        const kz = a[1] + uz * acc + nz * side * (cw + 0.45);
        if (!nearJunction(kx, kz) && !inWater(kx, kz) && streets?.onWalk(kx, kz)) {
          if (rnd() < 0.25 * density.debris) {
            if (addProp("apocalypse_infra", "fallen_pole", kx, kz, baseDeg - side * (45 + rnd() * 55), { solid: true, rad: 1.6 })) infraCount++;
          } else if (rnd() < 0.12 * density.debris) {
            if (addProp("apocalypse_infra", "broken_hydrant", kx, kz, rnd() * 360)) infraCount++;
          }
        }
        acc += 65 + rnd() * 55;
      }
      acc -= len;
    }
  }

  // 8. Explicit authored hotspots from world.city.disaster.hotspots (scene metres → layout metres)
  for (const h of disaster.hotspots || []) {
    const hx = h.at[0] + ox, hz = h.at[1] + oz, dir = h.dir ?? 0;
    const [ux, uz] = rotXZ(0, 1, dir), [nx, nz] = [-uz, ux];
    if (h.kind === "pileup" || h.kind === "evac") {
      const cnt = Math.min(8, Math.max(2, h.count ?? 4));
      for (let c = 0; c < cnt; c++) {
        const vx = hx + ux * (c - (cnt - 1) / 2) * 5.2 + nx * (rnd() - 0.5) * 2.6;
        const vz = hz + uz * (c - (cnt - 1) / 2) * 5.2 + nz * (rnd() - 0.5) * 2.6;
        addVeh(vx, vz, dir + (rnd() - 0.5) * 55, pickCivicVehicle(), null, true);
      }
      addProp("apocalypse_debris", "skid_scorch", hx - ux * 2.5, hz - uz * 2.5, dir, { ignoreClear: true });
      addProp("apocalypse_debris", "luggage_spill", hx + nx * 2.2, hz + nz * 2.2, rnd() * 360, { ignoreClear: true });
      addBody(hx - nx * 2.0, hz - nz * 2.0, dir + 90, "crawl_reach", true);
    } else if (h.kind === "checkpoint") {
      addProp("apocalypse_infra", "checkpoint_ruin", hx, hz, dir, { solid: true, rad: 2.6, ignoreClear: true });
      addVeh(hx - ux * 4.2 + nx * 1.5, hz - uz * 4.2 + nz * 1.5, dir + 28, { m: "emergency", variant: "riot_van" }, "wrecked", true);
      addBody(hx - ux * 1.4, hz - uz * 1.4, dir + 180, "barricade_fall", true);
    } else if (h.kind === "looting") {
      addProp("apocalypse_debris", "glass_spill", hx, hz, dir, { ignoreClear: true });
      addProp("apocalypse_infra", "looted_shelf", hx + nx * 1.6, hz + nz * 1.6, dir + 25, { solid: true, rad: 0.9, ignoreClear: true });
      addProp("apocalypse_debris", "paper_scatter", hx - nx * 1.2, hz - nz * 1.2, rnd() * 360, { ignoreClear: true });
    } else if (h.kind === "burn") {
      addProp("apocalypse_debris", "skid_scorch", hx, hz, dir, { ignoreClear: true });
      addVeh(hx + ux * 1.2, hz + uz * 1.2, dir + 35, { m: "car", variant: "sedan" }, "burnt", true);
    }
  }

  return { skipIdx, items, stats };
}
