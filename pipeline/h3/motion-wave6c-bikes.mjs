// Writes the H3 wave-6c test stage `episodes/_h3_wave6c_bikes/`: two wheels (engine/motion-board.js bike plans,
// clips/vehicles.js bike_mount / bike_ride / bike_tuck / bike_look_back / pillion_ride, motion-vehicle.js lean + stand +
// grips on the bars + bicycle cranks).
//   dr  gets on a dirt bike (from its left, the stand folds), rides off flat out, looks back, leans through a fast turn
//   rd  gets on a cruiser; pl climbs on behind and holds rd round the waist; they ride a turn, stop (rd's left foot down,
//       the bike leans onto it), ride on, stop; pl gets off, then rd (the stand goes down)
//   cy  gets on a bicycle, pedals off (the feet on the turning pedals), stops with a foot down, rides on, stops, gets off
//   node pipeline/h3/motion-wave6c-bikes.mjs [--probe] [--verbose]   then  node pipeline/h3/motion-check.mjs episodes/_h3_wave6c_bikes
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, ensureDir } from "../lib/common.mjs";

const ENGINE = path.join(ROOT, "channel", "h3", "engine");
const imp = (f) => import(pathToFileURL(path.join(ENGINE, f)).href);
const KIT = pathToFileURL(path.join(ROOT, "channel", "atlas", "kit")).href + "/";

const OUT = path.join(ROOT, "episodes", "_h3_wave6c_bikes");
const DURATION = 24.5;
const RIG = "d";

const cast = {
  rig: RIG,
  actors: {
    dr: { height: 1, expr: "focused", shirt: "#2f5a7a", trousers: "#2a2c33", shoes: "#3b2f27", cap: "#1d1f25" },
    rd: { height: 1, expr: "focused", coat: "#3d2f28", trousers: "#1c1e23", shoes: "#2a2320", hair: "crop", hairColor: "#1e1a18" },
    pl: { height: 0.95, expr: "calm", hoodie: "#7a5a2e", trousers: "#2a2c33", shoes: "#5d4737", hair: "ponytail", hairColor: "#3a2a1e" },
    cy: { height: 1, expr: "calm", shirt: "#4c6b3a", trousers: "#2a2c33", shoes: "#d8d2c8", hair: "crop", hairColor: "#2a2422" },
  },
};
const db = { id: "db", model: { id: "motorbike", variant: "dirt", seed: 3 }, curve: true, ease: "brake", round: 6,
  path: [{ t: 0, pos: [0, 0] }, { t: 4.0, pos: [0, 0] }, { t: 7.2, pos: [0, 20] }, { t: 9.0, pos: [-9, 28] }, { t: 10.4, pos: [-12, 28.6] }] };
const cr = { id: "cr", model: { id: "motorbike", variant: "cruiser", seed: 5 }, curve: true, ease: "brake", round: 6,
  path: [{ t: 0, pos: [3, 0] }, { t: 6.6, pos: [3, 0] }, { t: 10.0, pos: [3, 10] }, { t: 12.5, pos: [9, 16] }, { t: 13.6, pos: [11, 16.6] },
    { t: 15.0, pos: [11, 16.6] }, { t: 17.0, pos: [17, 17.2] }, { t: 18.0, pos: [19, 17.3] }] };
const bc = { id: "bc", model: { id: "motorbike", variant: "bicycle", seed: 6 }, curve: true, ease: "brake", round: 5,
  path: [{ t: 0, pos: [6.5, 0] }, { t: 4.2, pos: [6.5, 0] }, { t: 7.5, pos: [6.5, 6] }, { t: 10.5, pos: [10.5, 11] }, { t: 11.6, pos: [11.5, 12] },
    { t: 13.0, pos: [11.5, 12] }, { t: 15.5, pos: [14.5, 13.2] }, { t: 16.5, pos: [15.5, 13.4] }] };
const scene0 = { vehicles: [db, cr, bc] };
const { prepareVehicles } = await imp("vehicle-geo.js");
await prepareVehicles(scene0, KIT);
const V = await imp("motion-vehicle.js");
const spot = (v, name, t = 0) => { const p = V.vehiclePoint(v, name, t); return [p.x, p.z]; };
const from = (b, dx, dz) => [b[0] + dx, b[1] + dz];
const yawTo = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]);
const dbM = spot(db, "mount_l"), crM = spot(cr, "mount_l"), plM = spot(cr, "mount_pillion"), bcM = spot(bc, "mount_l");
const dr0 = from(dbM, 1.0, -1.8), rd0 = from(crM, 1.0, -1.4), pl0 = from(plM, 1.6, -2.4), cy0 = from(bcM, 1.6, -1.4);
// (off the pillion she steps clear of the rider getting off after her)
const plAway = (() => { const p = V.vehiclePoint(cr, "mount_pillion", 21), b = V.vehiclePoint(cr, "seat_pillion", 21); const dx = p.x - b.x, dz = p.z - b.z, l = Math.hypot(dx, dz); return [p.x + (dx / l) * 1.1 - 0.6, p.z + (dz / l) * 1.1]; })();
const walkTo = (vehicle, point, t0, arrive) => ({ t0, clip: "walk", to: { vehicle, point }, arrive, fade: 0.3 });
const actors = {
  dr: { motion: {
    start: { pos: dr0, yaw: yawTo(dr0, dbM) },
    segs: [{ t0: 0, clip: "idle_alert" }, walkTo("db", "mount_l", 0.1, 1.2),
      { t0: 4.8, clip: "bike_tuck", fade: 0.5 }, { t0: 6.9, clip: "bike_look_back", fade: 0.4 }, { t0: 7.9, clip: "bike_ride", fade: 0.4 }],
    board: [{ t: 1.3, vehicle: "db" }],
  } },
  rd: { motion: {
    start: { pos: rd0, yaw: yawTo(rd0, crM) },
    segs: [{ t0: 0, clip: "idle_alert" }, walkTo("cr", "mount_l", 0.1, 1.4), { t0: 23.8, clip: "idle_alert", fade: 0.3 }],
    board: [{ t: 1.5, vehicle: "cr" }],
    alight: [{ t: 21.3 }],
  } },
  pl: { motion: {
    start: { pos: pl0, yaw: yawTo(pl0, plM) },
    segs: [{ t0: 0, clip: "idle_alert" }, walkTo("cr", "mount_pillion", 2.0, 3.8), { t0: 21.1, clip: "walk", to: plAway, arrive: 23.2, fade: 0.4 }, { t0: 23.3, clip: "idle_alert", fade: 0.3 }],
    board: [{ t: 3.9, vehicle: "cr", seat: "seat_pillion", hold: "rd" }],
    alight: [{ t: 18.6 }],
  } },
  cy: { motion: {
    start: { pos: cy0, yaw: yawTo(cy0, bcM) },
    segs: [{ t0: 0, clip: "idle_alert" }, walkTo("bc", "mount_l", 0.3, 1.5), { t0: 19.6, clip: "idle_alert", fade: 0.3 }],
    board: [{ t: 1.6, vehicle: "bc" }],
    alight: [{ t: 17.2 }],
  } },
};

const prefabs = [{ type: "floor_plane", pos: [6, 0, 10], size: [80, 80], tex: "floorConcrete", repeat: [20, 20], color: "#646a74" }];
const world = {
  name: "H3 wave 6c: two wheels",
  background: "#0b1018",
  fog: { color: "#0d141f", density: 0.01 },
  look: { mode: "cine", tone: "aces", exposure: 2.1, env: 0.35, ao: { radius: 0.35, intensity: 1 }, bloom: { strength: 0.2, radius: 0.5, threshold: 1.2 }, dof: null, vignette: 0.3 },
  textures: { floorConcrete: { file: "common/floor_concrete.jpg", repeatX: 1, repeatY: 1 } },
  lights: [
    { type: "hemisphere", sky: "#8aa0c8", ground: "#2a2f3a", intensity: 1.15 },
    { id: "key", type: "directional", color: "#ffeedd", intensity: 2.6, pos: [26, 18, 2], target: [6, 0.8, 10], castShadow: true, shadowSize: 4096, shadowRadius: 3, bounds: [-28, 28, 28, -28], far: 80 },
  ],
  fx: {},
  prefabs,
};
const scene = {
  title: "H3 wave 6c two wheels test",
  duration: DURATION,
  capsuleRadius: 0.2,
  audio: {},
  vehicles: [db, cr, bc],
  camera: { fov: 38, shots: [
    // the dirt bike and the cruiser from their left, in front: dr and rd get on
    { t0: 0, t1: 4.2, fov: 40, pos0: [5.6, 2.0, 3.6], pos1: [5.4, 2.0, 3.4], look0: [1.6, 0.8, -0.3], look1: [1.6, 0.85, -0.3], ease: "smoothstep" },
    // pl climbs on behind rd; cy pedals off
    { t0: 4.2, t1: 6.8, fov: 40, pos0: [11.0, 2.4, -2.8], pos1: [10.8, 2.4, -2.4], look0: [4.4, 0.9, 0.6], look1: [4.8, 0.9, 1.2], ease: "smoothstep" },
    // dr flat out, a look back, the lean through the fast right turn — from ahead, outside the turn (the lean reads)
    { t0: 6.8, t1: 11.6, fov: 34, pos0: [-16, 2.0, 33], pos1: [-16.2, 2.0, 33.2], look0: [0, 1.0, 15], look1: [-8, 0.9, 27.5], ease: "smoothstep" },
    // the cruiser's turn and its stop: rd's foot goes down
    { t0: 11.6, t1: 15.4, fov: 40, frame: { on: "rd", size: "wide", from: 70, height: 2.6 }, follow: "pan" },
    // cy stops with a foot down and gets off
    { t0: 15.4, t1: 19.2, fov: 40, frame: { on: "cy", size: "wide", from: 60, height: 2.4 }, follow: "pan" },
    // the cruiser stopped: pl gets off, then rd puts the stand down
    { t0: 19.2, t1: DURATION, fov: 40, pos0: [21.5, 2.0, 21.4], pos1: [21.3, 2.0, 21.0], look0: [19.0, 0.85, 17.2], look1: [19.0, 0.85, 17.2], ease: "smoothstep" },
  ] },
  actors,
  contacts: [],
  shots: [],
};

ensureDir(OUT);
const write = (name, data) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(data, null, 1) + "\n", "utf8");
write("world.json", world);
write("cast.json", cast);
write("scene.json", scene);
console.log(`[H3 WAVE6C BIKES] wrote ${OUT} (${DURATION}s, ${Object.keys(actors).length} actors)`);

// --- the bike gate: hands on the grips / round the rider (≤ 3 cm), feet on the pegs / pedals / the ground spot (≤ 3 cm),
// the pelvis on the seat (≤ 3 cm) while seated — every frame, the machines where they are
if (process.argv.includes("--probe")) {
  await imp("clips/index.js");
  const { compileSceneTracks, evalTrack, worldJoints } = await imp("motion-track.js");
  const { dimsForRig } = await imp("motion-ik.js");
  const sc = JSON.parse(fs.readFileSync(path.join(OUT, "scene.json"), "utf8"));
  await prepareVehicles(sc, KIT);
  const VS = new Map(sc.vehicles.map((v) => [v.id, v]));
  const tracks = compileSceneTracks(sc, Object.entries(cast.actors), (id, cfg) => dimsForRig(RIG, cfg));
  const JT = new Map();
  const joints = (id, t) => {
    const k = id + "@" + t.toFixed(4);
    if (!JT.has(k)) { const tr = tracks.get(id); JT.set(k, worldJoints(tr, evalTrack(tr, t))); }
    return JT.get(k);
  };
  const KEY = { handL: "haLP", handR: "haRP", footL: "anLP", footR: "anRP" };
  let bad = 0;
  for (const id of Object.keys(sc.actors)) {
    const tr = tracks.get(id), D = tr.dims;
    const W = { gap: 0, at: "", seat: 0, seatAt: "", per: {} };
    const reaches = (tr.reach || []).filter((r) => r.board && r.target);
    const seats = (tr.spec.ride || []).filter((r) => r.vehicle && r.point === "pelvis");
    for (let f = 0; f <= DURATION * 30; f++) {
      const t = f / 30;
      const J = joints(id, t);
      for (const r of reaches) {
        if (t < r.t0 + r.fade || t > r.t1 - r.fadeOut) continue;
        // (a later reach of the same limb takes over once it starts: the engine solves the list in order)
        if (reaches.some((q) => q !== r && q.limb === r.limb && q.t0 > r.t0 && t >= q.t0 && t <= q.t1)) continue;
        let want;
        if (r.target.vehicle) {
          const p = V.vehiclePoint(VS.get(r.target.vehicle), r.target.point, t);
          if (!p) continue;
          want = p;
        } else continue; // (round the rider: the body's surface — checked by eye)
        const foot = r.limb.startsWith("foot");
        if (foot) want.y += D.ankleH * D.scale;
        const d = want.distanceTo(J[KEY[r.limb]]);
        if (d > W.gap) { W.gap = d; W.at = `${r.limb}→${r.target.point} ${t.toFixed(2)}s`; }
        const key = `${r.limb}:${r.target.point}@${r.t0.toFixed(1)}`;
        W.per[key] = Math.max(W.per[key] || 0, d);
      }
      for (const r of seats) {
        if (t < r.t0 + r.fade || t > Math.min(r.t1, DURATION) - (r.fadeOut || 0)) continue;
        // (a later pelvis ride takes over once it starts — the lift off the peg of a tall seat hands over to the seat)
        if (seats.some((q) => q !== r && q.t0 > r.t0 && t >= q.t0 && t <= q.t1)) continue;
        const v = VS.get(r.vehicle), F = V.vehicleFrame(v, t);
        // (the seat + the ride's path — the slide toward the foot at a stop — + the pelvis offset)
        const pp = [0, 0, 0], K = r.path || [];
        if (K.length) {
          const i = K.findIndex((k) => k.t > t), a = i < 0 ? K.at(-1) : i === 0 ? K[0] : K[i - 1], b = i <= 0 ? a : K[i];
          const u = b === a ? 0 : (t - a.t) / (b.t - a.t), s3 = u * u * (3 - 2 * u);
          for (let c = 0; c < 3; c++) pp[c] = a.pos[c] + (b.pos[c] - a.pos[c]) * s3;
        }
        const want = V.vehicleLocalPoint(v, r.seat, t, F.at).add(new F.pos.constructor(...pp)).add(new F.pos.constructor(...(r.offset || [0, 0, 0]))).multiplyScalar(F.scale).applyQuaternion(F.quat).add(F.pos);
        const d = want.distanceTo(J.pelvisP);
        if (d > W.seat) { W.seat = d; W.seatAt = `${t.toFixed(2)}s`; }
      }
    }
    if (process.argv.includes("--verbose")) console.log("   ", Object.entries(W.per).map(([k, v]) => `${k} ${(v * 100).toFixed(1)}`).join(" · "));
    const flags = [W.gap > 0.03 && "LIMB_OFF", W.seat > 0.03 && "OFF_SEAT"].filter(Boolean);
    bad += flags.length;
    console.log(`  ${id.padEnd(4)} limb gap ${(W.gap * 100).toFixed(1)} cm (${W.at}) · pelvis off seat ${(W.seat * 100).toFixed(1)} cm (${W.seatAt})` + (flags.length ? `  ${flags.join(" ")}` : "  ok"));
  }
  console.log(`[H3 WAVE6C BIKE GATE] ${bad ? bad + " problem(s)" : "clean"}`);
  if (bad) process.exitCode = 1;
}
