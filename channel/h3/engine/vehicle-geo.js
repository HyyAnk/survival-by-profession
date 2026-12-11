// H3 wave 6 (vehicles): the GEOMETRY of a City Kit vehicle, read from its code model (channel/atlas/kit/models/<id>.mjs) —
// anchors (seats, doors' feet, grips, lamps), joints (doors, steering wheel, wheels), bounding box — so the motion core can
// seat a rider, put hands on the wheel and time a hit without a browser and without three.js meshes.
//
//   await prepareVehicles(sceneSpec [, kitBase])   once, before compileSceneTracks (the director and motion-check do it);
//                                                  every `scene.vehicles[]` entry with a `model` gets a hidden `_geo`
//   vehicleGeo(spec)                               -> the geo, or null (no model / not prepared: the old box sizes apply)
//
// The model's frame: tyres on y = 0, centred on x / z, nose to +z, +x = the car's left (the driver's side of a car).
// Derived points (not anchors of the model): `wheel_l` / `wheel_r` / `wheel_top` on the steering-wheel rim (radius measured
// from the joint's own mesh, the rim plane ⟂ its axis), turned by the wheel's angle at draw time (motion-vehicle.js).
// (kit.mjs is imported only by prepareVehicles: a stage without a model vehicle never loads the kit)
import { measureGlass } from "./vehicle-glass.js"; // (wave 6e: windows, windscreen, bonnet, grab poles)

const GEO = new WeakMap();
const DEFAULT_BASE = new URL("../../atlas/kit/", import.meta.url).href;

/** { id, variant, params } of a vehicle spec's `model` ("car" | { id, variant, … }) or null. */
export function modelOf(spec) {
  const m = spec && spec.model;
  if (!m) return null;
  if (typeof m === "string") return { id: m, params: {} };
  const { id, ...params } = m;
  return { id, params };
}

export const WATERCRAFT_IDS = new Set(["small_boat", "big_boat", "cruise_ship"]);
export const RAIL_IDS = new Set(["train"]);
export const HELI_IDS = new Set(["helicopter"]);
export const FIXED_WING_IDS = new Set(["small_plane", "cargo_plane", "airliner"]);
export const AIRCRAFT_IDS = new Set([...HELI_IDS, ...FIXED_WING_IDS]);

export function vehicleKind(spec) {
  const m = modelOf(spec);
  const id = (m && m.id) || spec?.type || "";
  if (WATERCRAFT_IDS.has(id)) return "watercraft";
  if (id === "motorbike") return "bike";
  if (AIRCRAFT_IDS.has(id)) return "aircraft";
  if (RAIL_IDS.has(id)) return "rail";
  return "road";
}

export const IS_WATERCRAFT = (spec) => vehicleKind(spec) === "watercraft";
export const IS_RAIL = (spec) => vehicleKind(spec) === "rail";
export const IS_AIRCRAFT = (spec) => vehicleKind(spec) === "aircraft";
export const IS_HELICOPTER = (spec) => {
  const m = modelOf(spec);
  return HELI_IDS.has((m && m.id) || spec?.type || "");
};
export const IS_FIXED_WING = (spec) => {
  const m = modelOf(spec);
  return FIXED_WING_IDS.has((m && m.id) || spec?.type || "");
};

export const VEHICLE_SCALE = {
  car: 1.16, pickup: 1.08, van: 1.04, truck: 1, bus: 1, emergency: 1, motorbike: 1,
  small_boat: 1.05, big_boat: 1, cruise_ship: 1, train: 1, helicopter: 1,
  small_plane: 1, cargo_plane: 1, airliner: 1, military: 1, work_machine: 1,
};

export const vehicleScale = (spec) => {
  const m = modelOf(spec);
  return m ? spec.scale ?? VEHICLE_SCALE[m.id] ?? 1 : 1;
};

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a) => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

/** The geometry of one built model result `r` (buildModel) -> the plain object the motion core reads. */
export function geoFromModel(r, id, params, meshBySlotN) {
  const anchors = Object.fromEntries(r.anchors.map((a) => [a.name, { pos: a.pos.slice(), dir: a.dir, axis: a.axis, palm: a.palm, kind: a.kind, node: a.node ?? null }]));
  const joints = Object.fromEntries(r.joints.map((j) => [j.name, { pivot: j.pivot.slice(), axis: unit(j.axis), kind: j.kind, parent: j.parent ?? null, min: j.min, max: j.max, rest: j.rest ?? 0 }]));
  const B = r.bbox;
  const geo = {
    id, params, anchors, joints,
    bbox: { min: B.min.slice(), max: B.max.slice() },
    size: [B.max[0] - B.min[0], B.max[1] - B.min[1], B.max[2] - B.min[2]],
    front: B.max[2], back: -B.min[2], halfW: Math.max(B.max[0], -B.min[0]),
  };
  // wheels / tracks: radius = hub height of a spinning wheel; track gauge = wheel/track span
  const spins = r.joints.filter((j) => j.kind === "spin" && /^wheel/.test(j.name));
  const scrolls = r.joints.filter((j) => j.kind === "scroll");
  geo.wheelR = spins.length ? Math.max(...spins.map((j) => j.pivot[1])) : 0.32;
  const zs = spins.map((j) => j.pivot[2]);
  geo.wheelbase = zs.length > 1 ? Math.max(...zs) - Math.min(...zs) : 2.6;
  geo.track = spins.length
    ? 2 * Math.max(...spins.map((j) => Math.abs(j.pivot[0])))
    : scrolls.length
      ? 2 * Math.max(...scrolls.map((j) => Math.abs(j.pivot[0])))
      : 1.5;
  if (scrolls.length) {
    geo.tracks = Object.fromEntries(scrolls.map((j) => [j.name, { pivot: j.pivot.slice(), axis: unit(j.axis), x: j.pivot[0], side: Math.sign(j.pivot[0]) || 1 }]));
  }
  if (joints.gun) {
    const gj = joints.gun;
    const isTank = id === "military" && params.variant === "tank";
    const isApc = id === "military" && params.variant === "apc";
    geo.gun = {
      pivot: gj.pivot.slice(),
      axis: gj.axis.slice(),
      min: gj.min,
      max: gj.max,
      rest: gj.rest ?? 0,
      muzzleZ: anchors.muzzle ? anchors.muzzle.pos[2] : gj.pivot[2] + 2.0,
      cutZ: gj.pivot[2] + (isTank ? 0.34 : isApc ? 0.24 : 0.28),
      maxRecoil: isTank ? 0.44 : isApc ? 0.16 : 0.24,
    };
  }
  // the steering wheel's rim: measured from its own mesh (the farthest vertex from the pivot, in the plane ⟂ the axis)
  const sw = r.joints.find((j) => j.name === "steering_wheel");
  if (sw) {
    const ax = unit(sw.axis);
    let rim = 0;
    for (const { pos } of Object.values(meshBySlotN(r, "steering_wheel"))) {
      for (let i = 0; i < pos.length; i += 3) {
        const d = [pos[i] - sw.pivot[0], pos[i + 1] - sw.pivot[1], pos[i + 2] - sw.pivot[2]];
        const along = dot(d, ax);
        rim = Math.max(rim, Math.hypot(d[0] - ax[0] * along, d[1] - ax[1] * along, d[2] - ax[2] * along));
      }
    }
    // the rim's plane: u = the car's left (x) made ⟂ the axis, v = axis × u (points up the wheel)
    const u = unit([1 - ax[0] * ax[0], -ax[0] * ax[1], -ax[0] * ax[2]]);
    let v = unit(cross(ax, u)), sgn = 1;
    if (v[1] < 0) { v = v.map((x) => -x); sgn = -1; }
    geo.wheel = { pivot: sw.pivot.slice(), axis: ax, r: rim > 0.05 ? rim - 0.012 : 0.16, u, v, sgn };
  }
  // wave 6b: the side doors (a hinge about the vertical, named door_f* / door_r* / door_front / door_mid / door_rear / wheelhouse_door),
  // measured from their own meshes as they hang shut: which way the leaf runs from the hinge (`along`, flat), how long it is,
  // its bottom / top, its outer / inner face — its handles and the spots to open / shut it from are derived from these (motion-vehicle.js doorPoint)
  geo.doors = {};
  for (const j of r.joints) {
    if (j.kind !== "hinge" || !/^(door_([fr]|front|mid|rear)|wheelhouse_door)/.test(j.name) || Math.abs(unit(j.axis)[1]) < 0.9) continue;
    let far = null, len = 0, yMin = Infinity, yMax = -Infinity, xMin = Infinity, xMax = -Infinity;
    for (const { pos } of Object.values(meshBySlotN(r, j.name))) {
      for (let i = 0; i < pos.length; i += 3) {
        const dx = pos[i] - j.pivot[0], dz = pos[i + 2] - j.pivot[2], d = Math.hypot(dx, dz);
        if (d > len) { len = d; far = [dx, dz]; }
        yMin = Math.min(yMin, pos[i + 1]); yMax = Math.max(yMax, pos[i + 1]);
        xMin = Math.min(xMin, pos[i]); xMax = Math.max(xMax, pos[i]);
      }
    }
    if (!far || len < 0.3) continue;
    const side = Math.sign(j.pivot[0]) || 1;
    // (the leaf runs along the body: its direction is the flat part of the far corner, kept on the body's own line)
    const along = [0, Math.sign(far[1]) || -1];
    geo.doors[j.name] = {
      pivot: j.pivot.slice(), axis: unit(j.axis), side, along, len: Math.abs(far[1]) || len,
      yMin, yMax, outerX: side > 0 ? xMax : xMin, innerX: side > 0 ? xMin : xMax,
      open: Math.min(j.max ?? 70, 55), max: j.max ?? 70,
    };
  }
  // wave 6b-2: what is under a high door (a truck / fire-engine cab): the step — the highest flat face of the body below the
  // sill, scanned from just outside the door inward at its middle (`step: { y (the lowest tread), x, treads }`; motion-board.js climbs a door whose
  // sill is higher than 0.6 m at the vehicle's scale)
  const upTris = [];
  for (const { pos } of Object.values(meshBySlotN(r, null))) {
    for (let i = 0; i < pos.length; i += 9) {
      const a = [pos[i], pos[i + 1], pos[i + 2]], b = [pos[i + 3], pos[i + 4], pos[i + 5]], c = [pos[i + 6], pos[i + 7], pos[i + 8]];
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n);
      if (l > 1e-9 && Math.abs(n[1] / l) > 0.85) upTris.push([a, b, c]);
    }
  }
  const sgn2 = (p, q, o) => (p[0] - o[0]) * (q[2] - o[2]) - (q[0] - o[0]) * (p[2] - o[2]);
  const topsAt = (x, z) => upTris.filter(([a, b, c]) => {
    const P = [x, 0, z], d1 = sgn2(P, a, b), d2 = sgn2(P, b, c), d3 = sgn2(P, c, a);
    return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
  }).map(([a, b, c]) => (a[1] + b[1] + c[1]) / 3);
  for (const d of Object.values(geo.doors)) {
    const zm = d.pivot[2] + d.along[1] * d.len * 0.5;
    for (let k = 0; k <= 12 && !d.step; k++) {
      const x = d.outerX + d.side * 0.05 - d.side * k * 0.04;
      // (a step is a thin plate: its top and bottom faces both count — the faces are grouped, each group's top is a tread)
      const ys = topsAt(x, zm).filter((y) => y > 0.15 && y < d.yMin - 0.08).sort((a, b) => a - b);
      if (!ys.length) continue;
      const treads = [];
      for (const y of ys) { if (treads.length && y - treads.at(-1) < 0.07) treads[treads.length - 1] = y; else treads.push(y); }
      d.step = { y: treads[0], x, treads };
    }
  }
  // the tailgate (a hinge about the across axis at the back): where its free edge is, shut
  const tg = r.joints.find((j) => j.name === "tailgate" && j.kind === "hinge");
  if (tg) {
    let mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
    for (const { pos } of Object.values(meshBySlotN(r, "tailgate"))) {
      for (let i = 0; i < pos.length; i += 3) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], pos[i + k]); mx[k] = Math.max(mx[k], pos[i + k]); }
    }
    // (and the back edge of the cab roof ahead of the bed: what a rider standing in the bed holds — scanned forward along
    //  the middle from the bed for the first flat face 0.6 m above the bed floor)
    const bedA = geo.anchors.bed;
    if (bedA) {
      for (let z = bedA.pos[2]; z < bedA.pos[2] + 3; z += 0.02) {
        const hi = topsAt(0, z).filter((y) => y > bedA.pos[1] + 0.6);
        if (hi.length) { geo.roofBack = { y: Math.max(...hi), z }; break; }
      }
    }
    if (mx[1] > mn[1]) geo.tailgate = { pivot: tg.pivot.slice(), axis: unit(tg.axis), top: mx[1], z: (mn[2] + mx[2]) / 2, halfW: (mx[0] - mn[0]) / 2, len: mx[1] - tg.pivot[1], open: Math.min(tg.max ?? 90, 90) };
  }
  // roof hatches (`hatch` joint on military humvee/apc/tank/plow_beast & armored pickup): measured from the lid mesh
  geo.hatches = {};
  const hj = r.joints.find((j) => j.name === "hatch" && j.kind === "hinge");
  if (hj) {
    let mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
    for (const { pos } of Object.values(meshBySlotN(r, "hatch"))) {
      for (let i = 0; i < pos.length; i += 3) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], pos[i + k]); mx[k] = Math.max(mx[k], pos[i + k]); }
    }
    if (Number.isFinite(mn[0]) && mx[0] > mn[0]) {
      const cx = (mn[0] + mx[0]) / 2, zMid = (mn[2] + mx[2]) / 2;
      const rLid = Math.max((mx[0] - mn[0]) / 2, (mx[2] - mn[2]) / 2, 0.34);
      const openDir = hj.pivot[2] >= zMid ? 1 : -1; // +1 = front-hinged (armored pickup), -1 = rear-hinged (military)
      const hObj = {
        name: "hatch",
        parent: hj.parent ?? null,
        pivot: hj.pivot.slice(),
        axis: unit(hj.axis),
        cx,
        yBase: mn[1],
        yTop: mx[1],
        zBack: mn[2],
        zFront: mx[2],
        zMid,
        rLid,
        openDir,
        open: Math.min(hj.max ?? 100, 95),
        max: hj.max ?? 100,
      };
      geo.hatches.hatch = hObj;
      geo.hatch = hObj;
    }
  }
  // walkable roof deck (`geo.roof`): dominant broad flat surface in the upper half of road/military/emergency bodies
  if (!WATERCRAFT_IDS.has(id) && !AIRCRAFT_IDS.has(id) && !RAIL_IDS.has(id) && id !== "motorbike") {
    const zMinScan = B.min[2] + 0.25, zMaxScan = B.max[2] - 0.25;
    const minRoofY = Math.max(1.15, B.max[1] * 0.56);
    const roofBuckets = new Map();
    for (let z = zMinScan; z <= zMaxScan; z += 0.22) {
      const allY = [...topsAt(0, z), ...topsAt(-0.35, z), ...topsAt(0.35, z)].filter((y) => y >= minRoofY && y <= B.max[1] + 0.05);
      if (!allY.length) continue;
      allY.sort((a, b) => a - b);
      const yDeck = allY[Math.floor(allY.length * 0.5)];
      const key = Math.round(yDeck * 20) / 20;
      const bk = roofBuckets.get(key) || { ySum: 0, n: 0, zs: [] };
      bk.ySum += yDeck; bk.n++; bk.zs.push(z);
      roofBuckets.set(key, bk);
    }
    let bestRoof = null;
    for (const bk of roofBuckets.values()) {
      if (bk.n < 3) continue;
      const span = Math.max(...bk.zs) - Math.min(...bk.zs);
      if (span < 0.75) continue;
      const yAvg = bk.ySum / bk.n;
      const score = bk.n * (1 + yAvg * 0.15);
      if (!bestRoof || score > bestRoof.score) bestRoof = { y: yAvg, zMin: Math.min(...bk.zs), zMax: Math.max(...bk.zs), score };
    }
    if (bestRoof) {
      const yR = bestRoof.y;
      const zMidR = (bestRoof.zMin + bestRoof.zMax) / 2;
      let xMin = 0, xMax = 0;
      for (let x = 0; x >= B.min[0]; x -= 0.08) {
        if (topsAt(x, zMidR).some((y) => Math.abs(y - yR) < 0.18)) xMin = x; else break;
      }
      for (let x = 0; x <= B.max[0]; x += 0.08) {
        if (topsAt(x, zMidR).some((y) => Math.abs(y - yR) < 0.18)) xMax = x; else break;
      }
      const halfW = Math.max(0.45, Math.min(geo.halfW - 0.06, Math.max(-xMin, xMax, 0.55)));
      const rearYs = topsAt(0, B.min[2] + 0.18).filter((y) => y > 0.18 && y < yR - 0.35);
      const stepY = rearYs.length ? Math.min(...rearYs) : Math.min(0.62, yR * 0.35);
      geo.roof = {
        y: +yR.toFixed(3),
        zMin: +bestRoof.zMin.toFixed(3),
        zMax: +bestRoof.zMax.toFixed(3),
        zMid: +zMidR.toFixed(3),
        halfW: +halfW.toFixed(3),
        stepY: +stepY.toFixed(3),
        zBackEdge: +(B.min[2] - 0.05).toFixed(3),
      };
    }
  }
  // unified cargo / bed geometry for `pickup` (`bed`) AND large `truck` (`cargo`: box, flatbed, tow, army, bucket, semi)
  if (id === "pickup" || id === "truck" || id === "van" || id === "emergency") {
    const cargoA = geo.anchors.bed || geo.anchors.cargo || null;
    if (cargoA) {
      const yFlr = cargoA.pos[1], zC = cargoA.pos[2];
      let zMinC = zC, zMaxC = zC;
      for (let z = zC; z >= B.min[2]; z -= 0.1) {
        if (topsAt(0, z).some((y) => Math.abs(y - yFlr) < 0.18)) zMinC = z; else if (z < zC - 0.4) break;
      }
      for (let z = zC; z <= B.max[2]; z += 0.1) {
        if (topsAt(0, z).some((y) => Math.abs(y - yFlr) < 0.18)) zMaxC = z; else if (z > zC + 0.4) break;
      }
      let rack = null;
      for (let z = zMaxC; z <= Math.min(B.max[2], zMaxC + 1.5); z += 0.04) {
        const hi = topsAt(0, z).filter((y) => y > yFlr + 0.85);
        if (hi.length) { rack = { y: Math.max(...hi), z }; break; }
      }
      if (!rack && geo.roofBack) rack = { ...geo.roofBack };
      const railL = geo.anchors.bed_rail_l;
      let railY = railL ? railL.pos[1] : null;
      const halfWC = railL ? Math.abs(railL.pos[0]) : Math.max(0.72, geo.halfW - 0.14);
      if (railY == null) {
        const edgeYs = topsAt(geo.halfW - 0.12, zC).filter((y) => y >= yFlr + 0.15 && y <= yFlr + 1.15);
        railY = edgeYs.length ? Math.max(...edgeYs) : yFlr + 0.24;
      }
      const openJoint = ["tailgate", "ramp", "rear_door", "tarp", "back_doors", "back_l"].find((jn) => geo.joints[jn]) || null;
      const openJ = openJoint ? geo.joints[openJoint] : null;
      let rampGeo = null;
      if (openJoint === "ramp" && openJ) {
        let mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
        for (const { pos } of Object.values(meshBySlotN(r, "ramp"))) {
          for (let i = 0; i < pos.length; i += 3) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], pos[i + k]); mx[k] = Math.max(mx[k], pos[i + k]); }
        }
        rampGeo = {
          pivot: openJ.pivot.slice(),
          axis: unit(openJ.axis),
          top: mx[1],
          len: Math.max(0.6, mx[1] - openJ.pivot[1]),
          open: Math.min(openJ.max ?? 122, 122),
        };
      }
      const stepYs = topsAt(0, B.min[2] + 0.08).filter((y) => y > 0.18 && y < yFlr - 0.08);
      const stepY = stepYs.length ? Math.max(...stepYs) : Math.max(0.35, yFlr * 0.55);
      const vName = params.variant || "";
      const hasRoof = id === "van" || id === "emergency" || (id === "truck" && (vName === "box" || vName === "army" || vName === "semi"));
      geo.cargo = {
        anchor: geo.anchors.bed ? "bed" : "cargo",
        yFloor: +yFlr.toFixed(3),
        zMin: +zMinC.toFixed(3),
        zMax: +zMaxC.toFixed(3),
        zMid: +((zMinC + zMaxC) / 2).toFixed(3),
        halfW: +halfWC.toFixed(3),
        railY: +railY.toFixed(3),
        rack,
        openJoint,
        openMax: openJ ? Math.min(openJ.max ?? 110, openJoint === "rear_door" ? 1.52 : openJoint === "ramp" ? 122 : 108) : 0,
        ramp: rampGeo,
        stepY: +stepY.toFixed(3),
        zBack: +(B.min[2] - 0.05).toFixed(3),
        hasRoof,
        isBucket: id === "truck" && vName === "bucket",
      };
    }
  }
  geo.glass = measureGlass(r, meshBySlotN, geo, params); // (wave 6e)
  // watercraft hull metrics: gunwale height, cockpit floor, planing vs displacement, oar pivots, wheelhouse door
  if (WATERCRAFT_IDS.has(id)) {
    const v = params.variant || (id === "small_boat" ? "rowboat" : id === "big_boat" ? "houseboat" : "mid_cruise");
    const planing = id === "small_boat" ? (v === "skiff" || v === "rib") : (id === "big_boat" && v === "patrol");
    let gunwaleY = id === "small_boat" ? 0.34 : (anchors.enter_side?.pos[1] ?? 0.9);
    let floorY = id === "small_boat" ? -0.02 : (anchors.deck?.pos[1] ?? 0.72);
    if (id === "small_boat") {
      let maxSideY = -Infinity, minCockpitY = Infinity;
      for (const { pos } of Object.values(meshBySlotN(r, null))) {
        for (let i = 0; i < pos.length; i += 3) {
          const px = pos[i], py = pos[i + 1], pz = pos[i + 2];
          if (Math.abs(pz) <= geo.front * 0.45) {
            if (Math.abs(px) >= geo.halfW * 0.65 && py < 0.75) maxSideY = Math.max(maxSideY, py);
            if (Math.abs(px) <= geo.halfW * 0.35 && py >= -0.15 && py <= 0.12) minCockpitY = Math.min(minCockpitY, py);
          }
        }
      }
      if (Number.isFinite(maxSideY) && maxSideY > 0.1) gunwaleY = maxSideY;
      if (Number.isFinite(minCockpitY) && minCockpitY < 0.15) floorY = Math.max(-0.08, minCockpitY);
    }
    const enter = anchors.enter_side || anchors.gangway_l || null;
    geo.hull = {
      variant: v,
      planing,
      front: geo.front,
      back: geo.back,
      halfW: geo.halfW,
      draft: Math.max(0.15, -B.min[1]),
      freeboard: Math.max(0.25, B.max[1]),
      gunwaleY,
      floorY,
      deckY: anchors.deck?.pos[1] ?? (enter ? enter.pos[1] : floorY),
      boardZ: enter ? enter.pos[2] : (anchors.seat_driver?.pos[2] ?? 0),
    };
  }
  // aircraft (helicopter) cabin, skids, sliding doors, and rotor geometry
  if (id === "helicopter") {
    const v = params.variant || "utility";
    const isTrans = v === "transport";
    const sd = anchors.seat_driver?.pos || [-0.44, 0.84, 3.21];
    const el = anchors.enter_l?.pos || [-1.58, 0, 1.68];
    const er = anchors.enter_r?.pos || [1.58, 0, 1.68];
    const wn = anchors.winch?.pos || [1.30, 1.56, 2.08];
    const rm = joints.rotor_main, rt = joints.rotor_tail;
    let rotorR = isTrans ? 6.4 : 5.05, tailRotorR = isTrans ? 1.08 : 0.82;
    if (rm) {
      let maxR = 0;
      for (const { pos } of Object.values(meshBySlotN(r, "rotor_main"))) {
        for (let i = 0; i < pos.length; i += 3) {
          maxR = Math.max(maxR, Math.hypot(pos[i] - rm.pivot[0], pos[i + 2] - rm.pivot[2]));
        }
      }
      if (maxR > 1.5) rotorR = maxR;
    }
    if (rt) {
      let maxR = 0;
      for (const { pos } of Object.values(meshBySlotN(r, "rotor_tail"))) {
        for (let i = 0; i < pos.length; i += 3) {
          maxR = Math.max(maxR, Math.hypot(pos[i + 1] - rt.pivot[1], pos[i + 2] - rt.pivot[2]));
        }
      }
      if (maxR > 0.25) tailRotorR = maxR;
    }
    const heliDoors = {};
    for (const dn of ["door_l", "door_r"]) {
      const dj = joints[dn];
      if (!dj) continue;
      let yMin = Infinity, yMax = -Infinity, zMin = Infinity, zMax = -Infinity, xMin = Infinity, xMax = -Infinity;
      for (const { pos } of Object.values(meshBySlotN(r, dn))) {
        for (let i = 0; i < pos.length; i += 3) {
          xMin = Math.min(xMin, pos[i]); xMax = Math.max(xMax, pos[i]);
          yMin = Math.min(yMin, pos[i + 1]); yMax = Math.max(yMax, pos[i + 1]);
          zMin = Math.min(zMin, pos[i + 2]); zMax = Math.max(zMax, pos[i + 2]);
        }
      }
      if (!Number.isFinite(yMin)) continue;
      const side = dn === "door_r" ? 1 : -1;
      heliDoors[dn] = {
        pivot: dj.pivot.slice(),
        axis: dj.axis.slice(),
        side,
        xDoor: side > 0 ? xMax : xMin,
        xInner: side > 0 ? xMin : xMax,
        yMin,
        yMax,
        zMin,
        zMax,
        zMid: (zMin + zMax) * 0.5,
        max: dj.max ?? (isTrans ? 1.72 : 1.22),
      };
    }
    const yFloor = isTrans ? 0.70 : 0.58;
    const yCabRoof = isTrans ? 2.88 : 2.26;
    const xSkid = isTrans ? 1.32 : 1.06;
    const xCab = (isTrans ? 2.38 : 1.84) * 0.5;
    const zDoorMid = el[2];
    const zBench = isTrans ? -0.04 : 0.40;
    geo.heli = {
      variant: v,
      yFloor,
      yCabRoof,
      xCab,
      xSkid,
      ySkidStep: (isTrans ? 0.052 : 0.044) + 0.12,
      zDoorMid,
      zBench,
      yBench: yFloor + 0.34,
      xDoorMax: Math.max(Math.abs(er[0]), xSkid),
      winchPos: wn.slice(),
      rotorMain: rm ? { pivot: rm.pivot.slice(), radius: rotorR } : { pivot: [0, yCabRoof + 1.2, 1.2], radius: rotorR },
      rotorTail: rt ? { pivot: rt.pivot.slice(), radius: tailRotorR } : { pivot: [-0.24, 2.6, -6.2], radius: tailRotorR },
      doors: heliDoors,
      cockpitSeat: sd.slice(),
    };
  }
  // fixed-wing aircraft metrics: props/turbofans, retractable gears & bay doors, wheels, fuselage doors/sills, cockpit & boarding anchors
  if (FIXED_WING_IDS.has(id)) {
    const v = params.variant || (id === "small_plane" ? "cessna" : id === "cargo_plane" ? "turboprop_cargo" : "narrowbody");
    const props = [];
    for (const [jName, j] of Object.entries(joints)) {
      if (!jName.startsWith("prop_") && !jName.startsWith("fan_")) continue;
      let maxR = 0;
      for (const { pos } of Object.values(meshBySlotN(r, jName))) {
        for (let i = 0; i < pos.length; i += 3) {
          maxR = Math.max(maxR, Math.hypot(pos[i] - j.pivot[0], pos[i + 1] - j.pivot[1]));
        }
      }
      props.push({
        name: jName,
        isFan: jName.startsWith("fan_"),
        pivot: j.pivot.slice(),
        radius: maxR > 0.15 ? maxR : (jName.startsWith("fan_") ? 0.85 : 0.95),
      });
    }
    const gears = ["gear_f", "gear_l", "gear_r"].filter((g) => !!joints[g]);
    const gearDoors = Object.keys(joints).filter((k) => k.startsWith("gear_door_"));
    const wheels = {};
    let wheelR = 0.28;
    for (const wn of ["wheel_f", "wheel_l", "wheel_r"]) {
      const wj = joints[wn];
      if (!wj) continue;
      let rEst = wj.pivot[1];
      for (const { pos } of Object.values(meshBySlotN(r, wn))) {
        for (let i = 0; i < pos.length; i += 3) {
          rEst = Math.max(rEst, Math.hypot(pos[i + 1] - wj.pivot[1], pos[i + 2] - wj.pivot[2]));
        }
      }
      wheels[wn] = { pivot: wj.pivot.slice(), radius: rEst > 0.08 ? rEst : wj.pivot[1] };
      if (wn === "wheel_l" || wn === "wheel_f") wheelR = Math.max(wheelR, wheels[wn].radius);
    }
    const doors = {};
    for (const dn of ["door_l", "door_r", "door_fl", "door_rl", "canopy", "ramp", "cargo_door"]) {
      const dj = joints[dn];
      if (!dj) continue;
      let xMin = Infinity, xMax = -Infinity, yMin = Infinity, yMax = -Infinity, zMin = Infinity, zMax = -Infinity;
      for (const { pos } of Object.values(meshBySlotN(r, dn))) {
        for (let i = 0; i < pos.length; i += 3) {
          xMin = Math.min(xMin, pos[i]); xMax = Math.max(xMax, pos[i]);
          yMin = Math.min(yMin, pos[i + 1]); yMax = Math.max(yMax, pos[i + 1]);
          zMin = Math.min(zMin, pos[i + 2]); zMax = Math.max(zMax, pos[i + 2]);
        }
      }
      if (!Number.isFinite(yMin)) continue;
      const side = dn === "door_r" ? 1 : (xMax < 0 ? -1 : xMin > 0 ? 1 : 0);
      doors[dn] = {
        name: dn,
        pivot: dj.pivot.slice(),
        axis: dj.axis.slice(),
        side,
        xDoor: side > 0 ? xMax : side < 0 ? xMin : (xMin + xMax) * 0.5,
        ySill: dn === "ramp" ? dj.pivot[1] : yMin,
        yMin,
        yMax,
        zMin,
        zMax,
        zMid: (zMin + zMax) * 0.5,
        width: Math.max(0.5, zMax - zMin),
        max: dj.max ?? 80,
      };
    }
    const sd = anchors.seat_driver?.pos || [0, 1.2, 2.0];
    const sf = anchors.seat_front?.pos || null;
    const primaryDoor = doors.door_fl || doors.door_l || doors.door_r || doors.door_rl || doors.canopy || doors.ramp || null;
    const ySill = primaryDoor ? primaryDoor.ySill : (sd[1] - 0.30);
    geo.plane = {
      id,
      variant: v,
      hasFloats: v === "floatplane",
      isJet: v === "bizjet" || v === "jet_cargo" || v === "fighter" || id === "airliner",
      retractable: gears.length > 0,
      props,
      gears,
      gearDoors,
      wheels,
      wheelR,
      zNose: wheels.wheel_f ? wheels.wheel_f.pivot[2] : geo.size[2] * 0.35,
      zMain: wheels.wheel_l ? wheels.wheel_l.pivot[2] : 0,
      xMain: wheels.wheel_l ? Math.abs(wheels.wheel_l.pivot[0]) : geo.size[0] * 0.14,
      doors,
      ySill,
      cockpitSeat: sd.slice(),
      coPilotSeat: sf ? sf.slice() : null,
      cargoPos: anchors.cargo?.pos ? anchors.cargo.pos.slice() : null,
      wingSpan: geo.size[0],
      length: geo.size[2],
    };
  }
  // rail metrics: bogie centers (measured from flanged wheel meshes), floorY, sliding doors, interior poles & coupler ends
  if (RAIL_IDS.has(id)) {
    const v = params.variant === "metro" ? "metro" : "commuter";
    const floorY = anchors.aisle_front?.pos[1] ?? (v === "metro" ? 0.96 : 1.06);
    const doorNames = ["doors_l1", "doors_l2", "doors_r1", "doors_r2"];
    const doors = {};
    for (const dn of doorNames) {
      const dj = joints[dn];
      if (!dj) continue;
      const side = dn.includes("_l") ? -1 : 1; // train.mjs: -X is left (`enter_l1`), +X is right (`enter_r1`)
      const enterA = anchors["enter_" + dn.slice(-2)];
      doors[dn] = {
        pivot: dj.pivot.slice(),
        z: enterA ? enterA.pos[2] : dj.pivot[2],
        side,
        slide: dj.max ?? (v === "metro" ? 1.18 : 1.16),
        width: v === "metro" ? 1.30 : 1.28,
        floorY,
      };
    }
    const zWheels = [];
    for (const { pos } of Object.values(meshBySlotN(r, null))) {
      for (let i = 0; i < pos.length; i += 3) {
        if (pos[i + 1] <= 0.45 && Math.abs(pos[i]) >= 0.62 && Math.abs(pos[i]) <= 0.85) zWheels.push(pos[i + 2]);
      }
    }
    const fwdWheels = zWheels.filter((z) => z > 0);
    const aftWheels = zWheels.filter((z) => z < 0);
    const bogieF = fwdWheels.length ? (Math.min(...fwdWheels) + Math.max(...fwdWheels)) * 0.5 : (v === "metro" ? 5.75 : 6.35);
    const bogieR = aftWheels.length ? (Math.min(...aftWheels) + Math.max(...aftWheels)) * 0.5 : (v === "metro" ? -5.75 : -6.35);
    const poles = [...(geo.glass?.poles || [])];
    if (!poles.length) {
      const poleX = v === "commuter" ? 0.46 : 0.34;
      const halfW = (v === "metro" ? 1.30 : 1.28) / 2 + 0.15;
      for (const dz of [doors.doors_l1?.z ?? 3.8, doors.doors_l2?.z ?? -3.8]) {
        for (const pz of [dz + halfW, dz - halfW]) {
          for (const sx of [-1, 1]) poles.push({ x: sx * poleX, z: pz, y0: floorY, y1: floorY + 2.14 });
        }
      }
    }
    geo.rail = {
      variant: v,
      hasCab: params.cab !== false,
      carLen: geo.size[2],
      bodyEndF: v === "metro" ? 8.66 : 9.64,
      bodyEndR: v === "metro" ? -8.66 : -9.64,
      bogieF,
      bogieR,
      floorY,
      xGauge: 0.72,
      doors,
      poles,
    };
  }
  const hydraulics = measureHydraulics(r, id, params, joints, anchors, meshBySlotN);
  if (hydraulics) geo.hydraulics = hydraulics;
  return geo;
}

function jointBox(r, meshBySlotN, node, pred = null) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  let count = 0;
  for (const { pos } of Object.values(meshBySlotN(r, node))) {
    for (let i = 0; i < pos.length; i += 3) {
      const x = pos[i], y = pos[i + 1], z = pos[i + 2];
      if (pred && !pred(x, y, z)) continue;
      if (x < min[0]) min[0] = x; if (x > max[0]) max[0] = x;
      if (y < min[1]) min[1] = y; if (y > max[1]) max[1] = y;
      if (z < min[2]) min[2] = z; if (z > max[2]) max[2] = z;
      count++;
    }
  }
  return count ? { min, max, count } : null;
}

function measureHydraulics(r, id, params, joints, anchors, meshBySlotN) {
  const v = params?.variant || "";
  if (id === "work_machine" && v === "forklift" && joints.mast) {
    const tines = jointBox(r, meshBySlotN, "mast", (_x, y, z) => z > 0.84 && y < 0.16);
    const br = jointBox(r, meshBySlotN, "mast", (_x, y, z) => y > 0.60 && z >= 0.72 && z <= 0.94);
    const forkTopY = tines ? tines.max[1] : 0.085;
    const forkZ0 = tines ? tines.min[2] : 0.88;
    const forkZ1 = tines ? tines.max[2] : 1.70;
    const forkHalfW = tines ? Math.max(Math.abs(tines.min[0]), Math.abs(tines.max[0])) : 0.28;
    const backrestZ = br ? (br.min[2] + br.max[2]) / 2 : 0.83;
    const backrestTopY = br ? Math.min(br.max[1], forkTopY + 1.15) : forkTopY + 1.12;
    return {
      kind: "forklift", primary: "mast", working: ["mast"],
      forkTopY, forkZ0, forkZ1, forkHalfW, backrestZ, backrestTopY,
      leverMast: [0.16, 1.13, 0.28],
      wheelFallback: { pos: [0, 1.15, 0.21], r: 0.14 },
    };
  }
  if (id === "truck" && v === "bucket" && joints.boom) {
    const zCut = joints.boom.pivot[2] - 3.6;
    const bsk = jointBox(r, meshBySlotN, "boom", (x, y, z) => z < zCut && Math.abs(x) <= 0.60 && y < 3.7);
    const floorY = bsk ? bsk.min[1] + 0.10 : 2.54;
    const rimY = bsk ? bsk.max[1] : 3.515;
    const zMin = bsk ? bsk.min[2] : -4.19, zMax = bsk ? bsk.max[2] : -3.37;
    const halfW = bsk ? Math.max(0.28, Math.min(Math.abs(bsk.min[0]), Math.abs(bsk.max[0])) - 0.05) : 0.38;
    const halfD = Math.max(0.28, (zMax - zMin) / 2 - 0.05);
    const zMid = (zMin + zMax) / 2;
    return {
      kind: "line_truck", primary: "boom", working: ["boom"],
      floorPos: [0, floorY, zMid], rimY, halfW, halfD,
      controlPos: [0, rimY - 0.20, zMax - 0.08],
    };
  }
  if (id === "emergency" && v === "fire_engine" && joints.ladder) {
    const lad = jointBox(r, meshBySlotN, "ladder");
    const topA = anchors.ladder_top ? anchors.ladder_top.pos : [0, 3.16, 4.10];
    const zBack = lad ? lad.min[2] : -3.45;
    const zTip = lad ? Math.max(topA[2], lad.max[2] - 0.10) : 4.10;
    const halfW = lad ? Math.max(0.28, Math.max(Math.abs(lad.min[0]), Math.abs(lad.max[0])) - 0.04) : 0.36;
    const lY = topA[1] - 0.04;
    return {
      kind: "fire_engine", primary: "ladder", working: ["ladder"],
      lY, zBack, zTip, halfW, rungStep: 0.34,
      tipStand: [0, lY, zTip - 0.12],
      tipGrabL: [-halfW, lY + 0.06, zTip - 0.14],
      tipGrabR: [halfW, lY + 0.06, zTip - 0.14],
    };
  }
  if (id === "work_machine" && v === "mobile_crane" && joints.boom) {
    const bm = jointBox(r, meshBySlotN, "boom");
    const hookRest = anchors.hook ? anchors.hook.pos.slice() : [0, 2.16, 6.56];
    const boomHead = bm ? [0, bm.max[1] - 0.16, bm.max[2] - 0.18] : [0, 3.22, 6.32];
    const cableTop = [0, boomHead[1] + 0.02, hookRest[2]];
    return {
      kind: "mobile_crane", primary: "boom", working: ["slew", "boom"],
      boomHead, hookRest, cableTop,
      craneCabSeat: [-0.82, 2.26, -0.82],
      craneCabEnter: [-1.45, 0, -0.82],
    };
  }
  const presets = {
    "work_machine:excavator": { kind: "excavator", primary: "boom", working: ["slew", "boom", "bucket"] },
    "work_machine:dozer": { kind: "dozer", primary: "blade", working: ["blade"] },
    "work_machine:combine": { kind: "combine", primary: "header", working: ["header"] },
    "military:tank": { kind: "tank", primary: "turret", working: ["turret", "gun"] },
    "military:apc": { kind: "apc", primary: "turret", working: ["turret", "gun", "hatch"] },
    "military:plow_beast": { kind: "plow_beast", primary: "plow", working: ["plow"] },
    "emergency:water_cannon": { kind: "water_cannon", primary: "turret", working: ["turret"] },
    "emergency:riot_van": { kind: "riot_van", primary: "cage", working: ["cage"] },
    "truck:tow": { kind: "tow", primary: "boom", working: ["boom"] },
    "truck:flatbed": { kind: "flatbed", primary: "ramp", working: ["ramp"] },
  };
  const key = `${id}:${v}`;
  if (presets[key]) {
    const working = presets[key].working.filter((n) => !!joints[n]);
    return working.length ? { ...presets[key], working } : null;
  }
  return null;
}

/** Build the geo of every model vehicle in the scene (idempotent). kitBase = URL of channel/atlas/kit/ (ends with '/'). */
export async function prepareVehicles(sceneSpec, kitBase = DEFAULT_BASE) {
  if ((sceneSpec?.vehicles || []).some(IS_RAIL)) {
    const { prepareRailVehicles } = await import("./rail.js");
    prepareRailVehicles(sceneSpec);
  }
  for (const spec of sceneSpec.vehicles || []) {
    const m = modelOf(spec);
    if (!m || GEO.has(spec)) continue;
    const kit = await import(`${kitBase}kit.mjs`);
    const mod = await import(`${kitBase}models/${m.id}.mjs`);
    const params = { ...(mod.meta.defaults || {}), ...m.params };
    GEO.set(spec, geoFromModel(kit.buildModel(mod, params, 0, {}), m.id, params, kit.meshBySlotN));
  }
}

export const vehicleGeo = (spec) => (spec && GEO.get(spec)) || null;
