// Writes the H3 wave-6c-2 test stage `episodes/_h3_wave6c_stunts/`: two-wheeler stunts (engine/motion-bike.js on the
// vehicle's `stunts`, motion-board.js bikeThrown, clips/vehicles.js bike_thrown / bike_mount_r).
//   dr  gets on a dirt bike, pulls a wheelie, jumps off a kicker ramp, skids to a stop (rear out right)
//   rd  gets on a cruiser from its RIGHT; pl climbs on behind; they ride off and crash — the bike goes down on its left and
//       slides, both are thrown over the bars, skid on their fronts and get up (pl lies a moment longer)
//   cy  gets on a bicycle from its right, rides, a stoppie as it brakes hard, stops with a foot down
//   node pipeline/h3/motion-wave6c-stunts.mjs [--probe] [--verbose]   then  node pipeline/h3/motion-check.mjs episodes/_h3_wave6c_stunts
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, ensureDir } from "../lib/common.mjs";

const ENGINE = path.join(ROOT, "channel", "h3", "engine");
const imp = (f) => import(pathToFileURL(path.join(ENGINE, f)).href);
const KIT = pathToFileURL(path.join(ROOT, "channel", "atlas", "kit")).href + "/";

const OUT = path.join(ROOT, "episodes", "_h3_wave6c_stunts");
const DURATION = 20;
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
  path: [{ t: 0, pos: [0, 0] }, { t: 3.8, pos: [0, 0] }, { t: 7.8, pos: [0, 28] }, { t: 9.8, pos: [0, 46] }, { t: 12.0, pos: [0, 54] }],
  stunts: [{ kind: "wheelie", t0: 4.9, t1: 6.5, angle: 26 }, { kind: "jump", t0: 8.1, t1: 8.95, ramp: { len: 2.4, h: 0.5 } }, { kind: "skid", t0: 10.6, t1: 12.0, side: "right", angle: 38 }] };
const cr = { id: "cr", model: { id: "motorbike", variant: "cruiser", seed: 5 }, curve: true, ease: "start", round: 6,
  path: [{ t: 0, pos: [5, 0] }, { t: 7.6, pos: [5, 0] }, { t: 11.4, pos: [5, 22] }, { t: 14, pos: [5, 44] }],
  stunts: [{ kind: "crash", t: 13.2, side: "left", riders: { pl: "lie" } }] };
const bc = { id: "bc", model: { id: "motorbike", variant: "bicycle", seed: 6 }, curve: true, ease: "brake", round: 5,
  path: [{ t: 0, pos: [10, 0] }, { t: 4.1, pos: [10, 0] }, { t: 7.9, pos: [10, 14] }, { t: 9.9, pos: [10, 21] }, { t: 10.9, pos: [10, 22.2] }],
  stunts: [{ kind: "stoppie", t0: 10.0, t1: 10.7, angle: 13 }] };
const scene0 = { vehicles: [db, cr, bc] };
const { prepareVehicles } = await imp("vehicle-geo.js");
await prepareVehicles(scene0, KIT);
const V = await imp("motion-vehicle.js");
const spot = (v, name, t = 0) => { const p = V.vehiclePoint(v, name, t); return [p.x, p.z]; };
const from = (b, dx, dz) => [b[0] + dx, b[1] + dz];
const yawTo = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]);
const dbM = spot(db, "mount_l"), crM = spot(cr, "mount_r"), plM = spot(cr, "mount_pillion"), bcM = spot(bc, "mount_r");
const dr0 = from(dbM, 1.0, -1.8), rd0 = from(crM, -1.0, -1.4), pl0 = from(plM, 1.6, -2.4), cy0 = from(bcM, -1.6, -1.4);
const walkTo = (vehicle, point, t0, arrive) => ({ t0, clip: "walk", to: { vehicle, point }, arrive, fade: 0.3 });
const actors = {
  dr: { motion: {
    start: { pos: dr0, yaw: yawTo(dr0, dbM) },
    segs: [{ t0: 0, clip: "idle_alert" }, walkTo("db", "mount_l", 0.1, 1.2), { t0: 7.0, clip: "bike_tuck", fade: 0.4 }, { t0: 10.2, clip: "bike_ride", fade: 0.4 }],
    board: [{ t: 1.3, vehicle: "db" }],
  } },
  rd: { motion: {
    start: { pos: rd0, yaw: yawTo(rd0, crM) },
    segs: [{ t0: 0, clip: "idle_alert" }, walkTo("cr", "mount_r", 0.1, 1.4)],
    board: [{ t: 1.5, vehicle: "cr", side: "right" }],
  } },
  pl: { motion: {
    start: { pos: pl0, yaw: yawTo(pl0, plM) },
    segs: [{ t0: 0, clip: "idle_alert" }, walkTo("cr", "mount_pillion", 2.4, 4.2)],
    board: [{ t: 4.3, vehicle: "cr", seat: "seat_pillion", hold: "rd" }],
  } },
  cy: { motion: {
    start: { pos: cy0, yaw: yawTo(cy0, bcM) },
    segs: [{ t0: 0, clip: "idle_alert" }, walkTo("bc", "mount_r", 0.3, 1.5)],
    board: [{ t: 1.6, vehicle: "bc", side: "right" }],
  } },
};

const prefabs = [{ type: "floor_plane", pos: [5, 0, 25], size: [90, 90], tex: "floorConcrete", repeat: [20, 20], color: "#646a74" }];
const world = {
  name: "H3 wave 6c-2: two-wheeler stunts",
  background: "#0b1018",
  fog: { color: "#0d141f", density: 0.01 },
  look: { mode: "cine", tone: "aces", exposure: 2.1, env: 0.35, ao: { radius: 0.35, intensity: 1 }, bloom: { strength: 0.2, radius: 0.5, threshold: 1.2 }, dof: null, vignette: 0.3 },
  textures: { floorConcrete: { file: "common/floor_concrete.jpg", repeatX: 1, repeatY: 1 } },
  lights: [
    { type: "hemisphere", sky: "#8aa0c8", ground: "#2a2f3a", intensity: 1.15 },
    { id: "key", type: "directional", color: "#ffeedd", intensity: 2.6, pos: [30, 20, 14], target: [5, 0.8, 25], castShadow: true, shadowSize: 4096, shadowRadius: 3, bounds: [-40, 40, 40, -40], far: 80 },
  ],
  fx: {},
  prefabs,
};
const scene = {
  title: "H3 wave 6c-2 two-wheeler stunts test",
  duration: DURATION,
  capsuleRadius: 0.2,
  audio: {},
  vehicles: [db, cr, bc],
  camera: { fov: 38, shots: [
    // all three get on: dr from the dirt bike's left, rd and cy from their machines' right
    { t0: 0, t1: 5.6, fov: 50, pos0: [5, 3.2, 11.5], pos1: [5, 3.2, 11.0], look0: [5, 0.7, -0.4], look1: [5, 0.75, -0.4], ease: "smoothstep" },
    // dr's wheelie and the jump, from its left side, panning
    { t0: 5.6, t1: 9.6, fov: 38, frame: { on: "dr", size: "wide", from: 90, height: 1.8 }, follow: "track", beat: "the wheelie and the jump" },
    // cy's stoppie
    { t0: 9.6, t1: 10.9, fov: 38, frame: { on: "cy", size: "wide", from: 75, height: 1.8 }, follow: "pan" },
    // dr's skid stop, from ahead and above (the rear swung out reads)
    { t0: 10.9, t1: 12.4, fov: 40, frame: { on: "dr", size: "wide", from: 60, height: 6.5 }, follow: "still" },
    // the crash: down on its left, sliding; both thrown
    { t0: 12.4, t1: 16.4, fov: 42, pos0: [15, 3.4, 29], pos1: [15, 4.2, 39.5], look0: [5, 0.8, 33], look1: [3.2, 0.4, 44.2], ease: "smoothstep", beat: "the crash" },
    // they get up (pl lies a while)
    { t0: 16.4, t1: DURATION, fov: 40, frame: { on: "rd", size: "wide", from: 55, height: 2.6 }, follow: "pan" },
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
console.log(`[H3 WAVE6C STUNTS] wrote ${OUT} (${DURATION}s, ${Object.keys(actors).length} actors)`);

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
  console.log(`[H3 WAVE6C STUNT GATE] ${bad ? bad + " problem(s)" : "clean"}`);
  if (bad) process.exitCode = 1;
}
