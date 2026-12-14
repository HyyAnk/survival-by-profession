import { junctionIncidents } from "./city-evacuation.js";
import { createSiteWriter, threshold } from "./city-disaster-catalog.js";

const degOf = (dx, dz) => (Math.atan2(dx, dz) * 180) / Math.PI;
const rotXZ = (x, z, deg) => {
  const th = (deg * Math.PI) / 180, c = Math.cos(th), s = Math.sin(th);
  return [x * c + z * s, -x * s + z * c];
};

const dist2Origin = ([x, z]) => Math.hypot(x, z);

export function planDisasterSites({ layout, streets, waterAt = () => null, onDeck = () => false,
  disaster, origin: [ox, oz] = [0, 0] }) {
  const { density, seed, world } = disaster;
  const inWater = (x, z) => !!waterAt(x, z) && !onDeck(x, z);
  const writer = createSiteWriter({ layout, world, seed, density, inWater, streets });
  const { rnd } = writer;

  // Build candidates in layout coordinates, independent of the episode stage.
  const carCandidates = [], treeCandidates = [], bldCandidates = [];
  layout.place.forEach((pl, idx) => {
    if (pl.m === "street_kit" && pl.p?.piece === "car" && density.traffic > 0) {
      if (rnd() < 0.90 * density.traffic) {
        carCandidates.push({ pl, idx });
      }
    } else if (pl.m === "street_kit" && pl.p?.piece === "tree" && density.debris > 0) {
      const minDecay = threshold(rnd(), density.debris, 0.14, 0.16);
      if (minDecay <= 1) treeCandidates.push({ pl, idx, minDecay });
    } else if (!pl.prop && !pl.bridge) {
      bldCandidates.push({ pl, idx });
    }
  });
  carCandidates.sort((a, b) => dist2Origin(a.pl.at) - dist2Origin(b.pl.at));
  treeCandidates.sort((a, b) => dist2Origin(a.pl.at) - dist2Origin(b.pl.at));
  bldCandidates.sort((a, b) => dist2Origin(a.pl.at) - dist2Origin(b.pl.at));

  const junctions = [...(streets?.junctions || [])].sort((a, b) => dist2Origin(a.p) - dist2Origin(b.p));
  const nearJunction = (x, z) => junctions.some(({ p }) => Math.hypot(x - p[0], z - p[1]) < 19);
  const junctionVehicles = junctionIncidents(writer, layout, streets, disaster);
  checkpoints(writer, junctions, density, inWater);
  roadIncidents(writer, roadSegments(layout.roads), density, inWater, nearJunction, junctionVehicles);
  replacements(writer, carCandidates, treeCandidates);
  storefronts(writer, bldCandidates, density, inWater, streets);
  infrastructure(writer, layout.roads, density, inWater, nearJunction, streets);
  storySites(writer, disaster.hotspots, ox, oz);
  return { events: writer.events, parking: carCandidates };
}

function checkpoints({ rnd, pick, begin, addVeh, addProp, addBody }, junctions, density, inWater) {
  let count = 0;
  for (const j of junctions) {
    if (count >= 32) break;
    const minDecay = threshold(rnd(), Math.max(density.traffic, density.debris), 0.38, 0.22);
    if (minDecay > 1) continue;
    const major = j.classes.includes("arterial") || j.classes.includes("freeway") || (j.classes.includes("drive") && j.arms.length >= 4);
    if (!major || !j.arms.length) continue;
    const arm = pick(j.arms);
    const [ax, az] = arm.p, [dx, dz] = arm.dir;
    const rot = degOf(-dx, -dz);
    if (inWater(ax, az)) continue;
    begin("checkpoint", [ax, az], { minDecay });
    if (addProp("apocalypse_infra", "checkpoint_ruin", ax, az, rot, { solid: true, rad: 2.8 })) {
      count++;
      const [vx, vz] = [ax + dx * 6.4 + (-dz) * (rnd() - 0.5) * 2.0, az + dz * 6.4 + dx * (rnd() - 0.5) * 2.0];
      const veh = rnd() < 0.62
        ? { m: "emergency", variant: pick(["riot_van", "swat", "fire_engine"]) }
        : { m: "military", variant: pick(["humvee", "apc"]) };
      addVeh(vx, vz, rot + (rnd() - 0.5) * 55, veh, "wrecked");
      addProp("apocalypse_debris", "skid_scorch", ax - dx * 2.8, az - dz * 2.8, rot);
      addBody(ax + dx * 1.4 + (rnd() - 0.5) * 2.0, az + dz * 1.4 + (rnd() - 0.5) * 2.0, rot + 180, "barricade_fall");
    }
  }
}

function roadSegments(roads) {
  const roadSegs = [];
  for (const r of roads || []) {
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
  return roadSegs.sort((u, v) => u.d0 - v.d0);
}

function roadIncidents(writer, roadSegs, density, inWater, nearJunction, junctionVehicles) {
  const { begin, rnd, addProp } = writer;
  let pileupVehs = junctionVehicles, paperCount = 0;
  for (const seg of roadSegs) {
    const { r, a, b, len, cw } = seg;
    const ux = (b[0] - a[0]) / len, uz = (b[1] - a[1]) / len, nx = -uz, nz = ux, baseDeg = degOf(ux, uz);
    const isMajor = r.cls !== "local";
    const step = (isMajor ? 58 : 78) / Math.max(0.35, density.traffic);
    let acc = 10 + rnd() * 20;
    while (acc < len) {
      const cx = a[0] + ux * acc, cz = a[1] + uz * acc;
      const prob = (isMajor ? 0.72 : 0.48) * density.traffic;
      if (pileupVehs < 260 && !nearJunction(cx, cz) && !inWater(cx, cz) && rnd() < prob) {
        pileupVehs += pileup(writer, { cx, cz, ux, uz, nx, nz, baseDeg, cw, isMajor }, density, 260 - pileupVehs);
      }
      if (paperCount < 320 && rnd() < 0.72 * density.debris) {
        begin("paper", [cx, cz]);
        const sx = a[0] + ux * (acc + (rnd() - 0.5) * 16) + nx * (rnd() - 0.5) * cw * 1.5;
        const sz = a[1] + uz * (acc + (rnd() - 0.5) * 16) + nz * (rnd() - 0.5) * cw * 1.5;
        if (addProp("apocalypse_debris", "paper_scatter", sx, sz, rnd() * 360)) paperCount++;
      }
      acc += step * (0.7 + rnd() * 0.6);
    }
  }
}

function pileup(writer, { cx, cz, ux, uz, nx, nz, baseDeg, cw, isMajor }, density, capacity) {
  const { begin, rnd, pickCivicVehicle, addVeh, addProp, addBody } = writer;
  let count = 0;
  begin("pileup", [cx, cz]);
  const nCars = isMajor ? 2 + Math.floor(rnd() * 4) : 1 + Math.floor(rnd() * 3);
  for (let c = 0; c < nCars && count < capacity; c++) {
    const along = (c - (nCars - 1) / 2) * (4.9 + rnd() * 1.4);
    const across = (rnd() - 0.5) * Math.max(1.8, cw * 1.35);
    const vx = cx + ux * along + nx * across;
    const vz = cz + uz * along + nz * across;
    const vRot = baseDeg + (rnd() < 0.28 ? 180 : 0) + (rnd() - 0.5) * 74;
    const spec = pickCivicVehicle();
    if (addVeh(vx, vz, vRot, spec)) {
      count++;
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
  return count;
}

function replacements({ rnd, pick, begin, pickCivicVehicle, addVeh, addProp }, carCandidates, treeCandidates) {
  let replacedCars = 0;
  for (const { pl, idx } of carCandidates) {
    if (replacedCars >= 320) break;
    if (rnd() < 0.80) {
      begin("parked", pl.at, { replaces: idx });
      const spec = rnd() < 0.72 ? { m: "car", variant: pick(["sedan", "hatchback", "estate", "suv", "coupe"]) } : pickCivicVehicle();
      const swerve = (rnd() < 0.50 ? (rnd() - 0.5) * 52 : (rnd() - 0.5) * 16);
      const off = (rnd() - 0.5) * 1.5;
      const [ox2, oz2] = rotXZ(0, off, pl.rot);
      if (addVeh(pl.at[0] + ox2, pl.at[1] + oz2, pl.rot + 90 + swerve, spec, null, 1.55)) replacedCars++;
    }
  }

  // Burn a share of street trees (separate cap)
  let burntTrees = 0;
  for (const { pl, idx, minDecay } of treeCandidates) {
    if (burntTrees >= 220) break;
    begin("tree", pl.at, { replaces: idx, minDecay });
    if (addProp("apocalypse_infra", "burnt_tree", pl.at[0], pl.at[1], pl.rot)) burntTrees++;
  }
}

function storefronts({ rnd, begin, addProp, addBody }, bldCandidates, density, inWater, streets) {
  let shopClutter = 0;
  for (const { pl, idx } of bldCandidates) {
    if (shopClutter >= 550) break;
    const isShop = pl.m === "shopfront_walkup" || pl.m === "big_box_store" || pl.m === "gas_station";
    const isBld = isShop || pl.m === "office_midrise" || pl.m === "rowhouse" || pl.m === "detached_house";
    if (!isBld) continue;

    const bd = pl.p?.d ?? 12, bw = pl.p?.w ?? 10;
    begin("storefront", pl.at, { building: idx });
    const [fx, fz] = rotXZ((rnd() - 0.5) * bw * 0.55, bd / 2 + 1.5, pl.rot);
    const wx = pl.at[0] + fx, wz = pl.at[1] + fz;
    if (inWater(wx, wz) || streets?.inRoad?.(wx, wz)) continue;

    if (isShop && rnd() < 0.62 * density.debris) {
      if (addProp("apocalypse_debris", "glass_spill", wx, wz, pl.rot, { minDamage: 1 })) shopClutter++;
    }
    if (isShop && rnd() < 0.42 * density.debris) {
      const [sx, sz] = rotXZ((rnd() - 0.5) * bw * 0.5, bd / 2 + 2.3, pl.rot);
      if (!streets?.inRoad?.(pl.at[0] + sx, pl.at[1] + sz)) {
        if (addProp(rnd() < 0.5 ? "apocalypse_infra" : "apocalypse_debris", rnd() < 0.5 ? "looted_shelf" : "cart_tipped", pl.at[0] + sx, pl.at[1] + sz, pl.rot + (rnd() - 0.5) * 50, { solid: true, rad: 0.9 })) shopClutter++;
      }
    }
    if (rnd() < 0.7 * density.debris) {
      const [rx, rz] = rotXZ((rnd() - 0.5) * bw * 0.4, bd / 2 + 1.8, pl.rot);
      if (addProp("apocalypse_debris", "rubble_mound", pl.at[0] + rx, pl.at[1] + rz, rnd() * 360, { solid: true, rad: 1.25, minDamage: 3 })) shopClutter++;
    }
    const minDecay = threshold(rnd(), density.debris, 0.28, 0.25);
    if (minDecay <= 1) {
      const [tx, tz] = rotXZ((rnd() - 0.5) * bw * 0.6, bd / 2 + 2.5, pl.rot);
      if (!streets?.inRoad?.(pl.at[0] + tx, pl.at[1] + tz)) {
        if (addProp("apocalypse_debris", rnd() < 0.45 ? "trash_pile" : "paper_scatter", pl.at[0] + tx, pl.at[1] + tz, rnd() * 360, { minDecay })) shopClutter++;
      }
    }
    if (rnd() < 0.14 * density.bodies) {
      const [bx, bz] = rotXZ((rnd() - 0.5) * bw * 0.5, bd / 2 + 0.95, pl.rot);
      addBody(pl.at[0] + bx, pl.at[1] + bz, pl.rot, "wall_sit", 1);
    }
  }
}

function infrastructure({ rnd, begin, addProp }, roads, density, inWater, nearJunction, streets) {
  let infraCount = 0;
  for (const r of roads || []) {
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
        if (!nearJunction(kx, kz) && !inWater(kx, kz) && streets?.onWalk?.(kx, kz)) {
          begin("infra", [kx, kz]);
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
}

// Only authored sites use scene coordinates.
function storySites({ rnd, begin, pickCivicVehicle, addVeh, addProp, addBody }, hotspots, ox, oz) {
  for (const h of hotspots || []) {
    const hx = h.at[0] + ox, hz = h.at[1] + oz, dir = h.dir ?? 0;
    begin(h.kind, [hx, hz], { authored: true, startDay: h.startDay ?? 1, startHour: h.startHour ?? 0 });
    const [ux, uz] = rotXZ(0, 1, dir), [nx, nz] = [-uz, ux];
    if (h.kind === "pileup" || h.kind === "evac") {
      const cnt = Math.min(8, Math.max(2, h.count ?? 4));
      for (let c = 0; c < cnt; c++) {
        const vx = hx + ux * (c - (cnt - 1) / 2) * 5.2 + nx * (rnd() - 0.5) * 2.6;
        const vz = hz + uz * (c - (cnt - 1) / 2) * 5.2 + nz * (rnd() - 0.5) * 2.6;
        addVeh(vx, vz, dir + (rnd() - 0.5) * 55, pickCivicVehicle());
      }
      addProp("apocalypse_debris", "skid_scorch", hx - ux * 2.5, hz - uz * 2.5, dir);
      addProp("apocalypse_debris", "luggage_spill", hx + nx * 2.2, hz + nz * 2.2, rnd() * 360);
      addBody(hx - nx * 2.0, hz - nz * 2.0, dir + 90, "crawl_reach");
    } else if (h.kind === "checkpoint") {
      addProp("apocalypse_infra", "checkpoint_ruin", hx, hz, dir, { solid: true, rad: 2.6 });
      addVeh(hx - ux * 4.2 + nx * 1.5, hz - uz * 4.2 + nz * 1.5, dir + 28, { m: "emergency", variant: "riot_van" }, "wrecked");
      addBody(hx - ux * 1.4, hz - uz * 1.4, dir + 180, "barricade_fall");
    } else if (h.kind === "looting") {
      addProp("apocalypse_debris", "glass_spill", hx, hz, dir);
      addProp("apocalypse_infra", "looted_shelf", hx + nx * 1.6, hz + nz * 1.6, dir + 25, { solid: true, rad: 0.9 });
      addProp("apocalypse_debris", "paper_scatter", hx - nx * 1.2, hz - nz * 1.2, rnd() * 360);
    } else if (h.kind === "burn") {
      addProp("apocalypse_debris", "skid_scorch", hx, hz, dir);
      addVeh(hx + ux * 1.2, hz + uz * 1.2, dir + 35, { m: "car", variant: "sedan" }, "burnt");
    }
  }
}
