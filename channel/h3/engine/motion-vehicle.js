// H3 motion core: simple vehicles — a moving thing that can HIT (the fall system's cause "vehicle").
// scene.json:  "vehicles": [{ "id": "car", "type": "car" | "van" | "pickup", "color": "#8a2f2a",
//                              "path": [{ "t": 0, "pos": [x, z] }, { "t": 2.4, "pos": [x, z] }, …], "ease": "linear" | "brake" }]
// The place on the path is a pure function of t (keys are joined by straight runs; "brake": the last run eases
// to a stop). The vehicle looks along its travel. No physics: the stage says where it drives; the fall system
// finds the moment its front reaches a body and throws the body the way the vehicle travels.
import * as THREE from "../vendor/three.module.js";

const SIZES = {
  car: { len: 4.2, wid: 1.75, body: 0.62, cabin: 0.5, cabinLen: 2.1, cabinBack: -0.25, wheel: 0.32, clear: 0.24 },
  van: { len: 4.9, wid: 1.9, body: 0.75, cabin: 0.95, cabinLen: 3.9, cabinBack: -0.35, wheel: 0.34, clear: 0.26 },
  pickup: { len: 5.0, wid: 1.85, body: 0.68, cabin: 0.62, cabinLen: 1.7, cabinBack: 0.55, wheel: 0.36, clear: 0.3 },
};
const smooth = (x) => x * x * (3 - 2 * x);

/** Place of a vehicle at t: { x, z, yaw, speed (m/s), dist (m travelled — the wheels turn by it) }. Pure. */
export function vehicleAt(spec, t) {
  const P = spec.path || [];
  if (!P.length) return { x: 0, z: 0, yaw: spec.yaw ?? 0, speed: 0, dist: 0 };
  const at = (tt) => {
    if (tt <= P[0].t) return { x: P[0].pos[0], z: P[0].pos[1], i: 0 };
    for (let i = 0; i + 1 < P.length; i++) {
      if (tt <= P[i + 1].t) {
        let k = (tt - P[i].t) / Math.max(1e-6, P[i + 1].t - P[i].t);
        // "brake": the last run slows to a stop (it covers the same ground: starts at twice the mean speed … no — ease out)
        if (spec.ease === "brake" && i === P.length - 2) k = 1 - (1 - k) * (1 - k);
        else if (spec.ease === "smooth") k = smooth(k);
        return { x: P[i].pos[0] + (P[i + 1].pos[0] - P[i].pos[0]) * k, z: P[i].pos[1] + (P[i + 1].pos[1] - P[i].pos[1]) * k, i };
      }
    }
    const L = P[P.length - 1];
    return { x: L.pos[0], z: L.pos[1], i: P.length - 2 };
  };
  const a = at(t), b = at(t + 1 / 120), c = at(Math.max(P[0].t, t - 1 / 120));
  // heading: along the run it is on (a parked vehicle keeps the heading of its first / last run)
  const i = Math.max(0, Math.min(P.length - 2, a.i));
  const yaw = P.length > 1 ? Math.atan2(P[i + 1].pos[0] - P[i].pos[0], P[i + 1].pos[1] - P[i].pos[1]) : spec.yaw ?? 0;
  let dist = 0;
  for (let j = 0; j < i; j++) dist += Math.hypot(P[j + 1].pos[0] - P[j].pos[0], P[j + 1].pos[1] - P[j].pos[1]);
  dist += Math.hypot(a.x - P[i].pos[0], a.z - P[i].pos[1]);
  return { x: a.x, z: a.z, yaw, speed: Math.hypot(b.x - c.x, b.z - c.z) * 60, dist };
}

/** Half length of a vehicle type (root is its middle): where its bumper is. */
export const vehicleHalfLength = (spec) => (SIZES[spec.type] || SIZES.car).len / 2;

/** Build the vehicle: a body, a cabin with dark glass, four wheels, two lamps. Returns { group, wheels, spec }. */
export function createVehicle(spec) {
  const S = SIZES[spec.type] || SIZES.car;
  const g = new THREE.Group();
  const paint = new THREE.MeshStandardMaterial({ color: new THREE.Color(spec.color || "#8a2f2a"), roughness: 0.45, metalness: 0.25 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x14181d, roughness: 0.35, metalness: 0.4 });
  const tyre = new THREE.MeshStandardMaterial({ color: 0x101113, roughness: 0.9 });
  const lamp = new THREE.MeshStandardMaterial({ color: 0xfff1c9, emissive: 0xffe2a0, emissiveIntensity: spec.lights === false ? 0 : 2.2 });
  const box = (w, h, l, mat, x, y, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
    return m;
  };
  box(S.wid, S.body, S.len, paint, 0, S.clear + S.body / 2, 0);
  box(S.wid * 0.9, S.cabin, S.cabinLen, paint, 0, S.clear + S.body + S.cabin / 2, S.cabinBack);
  // glass: a dark band round the cabin, a hair outside it (no coplanar faces)
  box(S.wid * 0.9 + 0.03, S.cabin * 0.55, S.cabinLen - 0.2, dark, 0, S.clear + S.body + S.cabin * 0.52, S.cabinBack);
  box(S.wid * 0.8, S.cabin * 0.55, S.cabinLen + 0.03, dark, 0, S.clear + S.body + S.cabin * 0.52, S.cabinBack);
  // bumpers, lamps
  box(S.wid * 1.02, 0.16, 0.14, dark, 0, S.clear + 0.14, S.len / 2 + 0.03);
  box(S.wid * 1.02, 0.16, 0.14, dark, 0, S.clear + 0.14, -S.len / 2 - 0.03);
  box(0.3, 0.14, 0.05, lamp, S.wid * 0.32, S.clear + S.body * 0.62, S.len / 2 + 0.03);
  box(0.3, 0.14, 0.05, lamp, -S.wid * 0.32, S.clear + S.body * 0.62, S.len / 2 + 0.03);
  const wheels = [];
  for (const sx of [1, -1]) for (const sz of [1, -1]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(S.wheel, S.wheel, 0.24, 20), tyre);
    w.rotation.z = Math.PI / 2;
    const hub = new THREE.Group();
    hub.position.set(sx * (S.wid / 2 - 0.08), S.wheel, sz * S.len * 0.31);
    hub.add(w);
    w.castShadow = true;
    g.add(hub);
    wheels.push({ hub, r: S.wheel });
  }
  return { group: g, wheels, spec };
}

/** Put a built vehicle where it is at t. */
export function applyVehicle(v, t) {
  const p = vehicleAt(v.spec, t);
  v.group.position.set(p.x, 0, p.z);
  v.group.rotation.y = p.yaw;
  for (const w of v.wheels) w.hub.rotation.x = p.dist / w.r;
}
