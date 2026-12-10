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

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a) => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

/** The geometry of one built model result `r` (buildModel) -> the plain object the motion core reads. */
export function geoFromModel(r, id, params, meshBySlotN) {
  const anchors = Object.fromEntries(r.anchors.map((a) => [a.name, { pos: a.pos.slice(), dir: a.dir, axis: a.axis, palm: a.palm, kind: a.kind }]));
  const joints = Object.fromEntries(r.joints.map((j) => [j.name, { pivot: j.pivot.slice(), axis: unit(j.axis), kind: j.kind, parent: j.parent ?? null, min: j.min, max: j.max, rest: j.rest ?? 0 }]));
  const B = r.bbox;
  const geo = {
    id, params, anchors, joints,
    bbox: { min: B.min.slice(), max: B.max.slice() },
    size: [B.max[0] - B.min[0], B.max[1] - B.min[1], B.max[2] - B.min[2]],
    front: B.max[2], back: -B.min[2], halfW: Math.max(B.max[0], -B.min[0]),
  };
  // wheels: radius = hub height of a spinning wheel; wheelbase = the front steer pivot to the rear wheels
  const spins = r.joints.filter((j) => j.kind === "spin" && /^wheel/.test(j.name));
  geo.wheelR = spins.length ? Math.max(...spins.map((j) => j.pivot[1])) : 0.32;
  const zs = spins.map((j) => j.pivot[2]);
  geo.wheelbase = zs.length > 1 ? Math.max(...zs) - Math.min(...zs) : 2.6;
  geo.track = spins.length ? 2 * Math.max(...spins.map((j) => Math.abs(j.pivot[0]))) : 1.5;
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
  // wave 6b: the side doors (a hinge about the vertical, named door_f* / door_r*), measured from their own meshes as they
  // hang shut: which way the leaf runs from the hinge (`along`, flat), how long it is, its bottom / top, its outer / inner
  // face — its handles and the spots to open / shut it from are derived from these (motion-vehicle.js doorPoint)
  geo.doors = {};
  for (const j of r.joints) {
    if (j.kind !== "hinge" || !/^door_[fr]/.test(j.name) || Math.abs(unit(j.axis)[1]) < 0.9) continue;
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
  geo.glass = measureGlass(r, meshBySlotN, geo, params); // (wave 6e)
  return geo;
}

/** Build the geo of every model vehicle in the scene (idempotent). kitBase = URL of channel/atlas/kit/ (ends with '/'). */
export async function prepareVehicles(sceneSpec, kitBase = DEFAULT_BASE) {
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
