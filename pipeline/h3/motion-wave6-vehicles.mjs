// Writes the H3 wave-6a test stage `episodes/_h3_wave6_vehicles/`: City Kit vehicles in the scene (engine/vehicle-geo.js,
// engine/motion-vehicle.js), turning paths, riders on the seats (motion-carry.js `ride: [{ vehicle, seat }]`), the driver's
// hands on the steering wheel (clips/vehicles.js `sit_drive` + reach `{ vehicle, point: "wheel_l" | "wheel_r" }`).
//   A  a sedan: the driver's door shuts, it sets off, an S of turns (left, then right), hits one of the dead INSIDE a turn
//      (the fall is timed by the bumper on the curve), brakes. Driver steering, a passenger leaning out of the turns.
//   B  a police car parks in reverse: forward past the bay, stop, back in with the wheel turned, a short pull forward.
//   node pipeline/h3/motion-wave6-vehicles.mjs [--probe]   then  node pipeline/h3/motion-check.mjs episodes/_h3_wave6_vehicles
//   --probe: the seat gate — head under the roof, hands on the rim, knees clear of the rim, over the whole stage
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, ensureDir } from "../lib/common.mjs";

const ENGINE = path.join(ROOT, "channel", "h3", "engine");
const imp = (f) => import(pathToFileURL(path.join(ENGINE, f)).href);
const KIT = pathToFileURL(path.join(ROOT, "channel", "atlas", "kit")).href + "/";

const OUT = path.join(ROOT, "episodes", "_h3_wave6_vehicles");
const DURATION = 17;
const RIG = "d";

const cast = {
  rig: RIG,
  actors: {
    drv: { height: 1, expr: "focused", hoodie: "#3a3e47", trousers: "#1c1e23", shoes: "#5d4737", cap: "#1d1f25" },
    pas: { height: 1, expr: "calm", coat: "#4a4038", trousers: "#1c1e23", shoes: "#3b2f27", hair: "crop", hairColor: "#2a2422" },
    cop: { height: 1, expr: "focused", shirt: "#2f3e55", trousers: "#1c1e23", shoes: "#2b2b2b", hair: "crop", hairColor: "#3a2a20" },
    z1: { zombie: true, height: 1, expr: "dead_snarl", shirt: "#8f8676", trousers: "#2d3548", shoes: "#4e3c2f" },
  },
};

// --- A: the sedan's drive (an S: left at the first corner, then right twice), its driver's door shut at the start
const carA = {
  id: "carA", model: { id: "car", variant: "sedan", seed: 3 }, curve: true, ease: "brake", round: 4.5,
  path: [
    { t: 0, pos: [0, -9] }, { t: 1.3, pos: [0, -9] },
    { t: 3.6, pos: [0, 3] }, { t: 5.3, pos: [9, 5.5] }, { t: 7.0, pos: [14, 13] },
    // (the hit is in the last turn, on the right corner of the bumper: the driver brakes at once and swerves left, so the
    //  car stops beside the body it threw, not on it)
    { t: 7.55, pos: [13.0, 15.4] }, { t: 8.9, pos: [12.2, 16.8] },
  ],
  joints: { door_fl: [[0, 62], [0.35, 62], [0.95, 0]] },
};
// --- B: the police car parks in reverse (three legs: forward, back with the wheel over, a short pull forward)
const T_B = 9.4;
const carB = {
  id: "carB", model: { id: "car", variant: "police", seed: 6 }, curve: true, ease: "brake", round: 2.6,
  path: [
    { t: 0, pos: [27, -7] }, { t: T_B + 0.4, pos: [27, -7] },
    { t: T_B + 2.7, pos: [27, 4], stop: true },
    // (back in: a swing across, then straight into the bay — it ends square between the lines)
    { t: T_B + 3.5, pos: [27, 2.2] }, { t: T_B + 4.9, pos: [23.95, -0.4] }, { t: T_B + 6.1, pos: [23.95, -3.0], stop: true },
    { t: T_B + 6.9, pos: [23.95, -2.6] },
  ],
  reverse: [[T_B + 2.7, T_B + 6.1]],
};
const scene0 = { vehicles: [carA, carB] };
const { prepareVehicles } = await imp("vehicle-geo.js");
await prepareVehicles(scene0, KIT);
const V = await imp("motion-vehicle.js");

// the dead one stands where the sedan will be half-way through its last right turn, facing it
const hitT = 6.55;
const ph = V.vehicleAt(carA, hitT), ahead = V.vehicleAt(carA, hitT + 0.25);
const zAt = [ph.x + (ahead.x - ph.x) * 3.2, ph.z + (ahead.z - ph.z) * 3.2];
const zFrom = [zAt[0] + 4.2, zAt[1] - 1.2]; // (from the right of the road, the inside of the turn)

const rider = (vehicle, seat, clip, extra = {}) => ({
  motion: {
    start: { pos: [0, 0], yaw: 0 },
    segs: [{ t0: 0, clip }],
    ride: [{ t0: 0, t1: DURATION, vehicle, seat, fade: 0, fadeOut: 0 }],
    ...extra,
  },
});
const hands = (vehicle) => ({
  reach: [
    { t0: 0, t1: DURATION, limb: "handL", target: { vehicle, point: "wheel_l" }, fade: 0, fadeOut: 0, hand: "grip" },
    { t0: 0, t1: DURATION, limb: "handR", target: { vehicle, point: "wheel_r" }, fade: 0, fadeOut: 0, hand: "grip" },
  ],
});
const actors = {
  drv: rider("carA", "seat_driver", "sit_drive", hands("carA")),
  pas: rider("carA", "seat_front", "sit_ride"),
  // (backing up he looks over his right shoulder, hands still on the wheel)
  cop: { motion: { ...rider("carB", "seat_driver", "sit_drive", hands("carB")).motion, segs: [{ t0: 0, clip: "sit_drive" }, { t0: T_B + 2.6, clip: "sit_drive_back", fade: 0.45 }, { t0: T_B + 6.0, clip: "sit_drive", fade: 0.5 }] } },
  // (it shambles in from the roadside, onto the sedan's line, and is still walking when the bumper reaches it)
  z1: { motion: { start: { pos: zFrom, yaw: Math.atan2(zAt[0] - zFrom[0], zAt[1] - zFrom[1]) }, segs: [{ t0: 0, clip: "z_shamble", to: [zAt[0] + (zAt[0] - zFrom[0]) * 0.3, zAt[1] + (zAt[1] - zFrom[1]) * 0.3], arrive: hitT + 1.6, through: true }] } },
};
const contacts = [{ kind: "fall", actor: "z1", zone: "torso", from: { vehicle: "carA" } }];

// a road: asphalt, a painted centre line in short dashes (laid 12 mm proud: no coplanar faces), kerbs
const prefabs = [{ type: "floor_plane", pos: [12, 0, 6], size: [90, 70], tex: "floorConcrete", repeat: [22, 18], color: "#646a74" }];
const box = (x, y0, y1, z0, z1, w, color) => ({ type: "wall_box", pos: [x, (y0 + y1) / 2, (z0 + z1) / 2], size: [w, y1 - y0, z1 - z0], color, cast: true });
for (let z = -12; z < 24; z += 3) prefabs.push(box(-3.2, 0, 0.012, z, z + 1.4, 0.14, "#d8d2b8"));
for (let z = -12; z < 10; z += 3) prefabs.push(box(29.6, 0, 0.012, z, z + 1.4, 0.14, "#d8d2b8"));
// the parking bay of B: two painted lines
prefabs.push(box(21.9, 0, 0.014, -5.2, 0.6, 0.18, "#f2ecd0"), box(26.0, 0, 0.014, -5.2, 0.6, 0.18, "#f2ecd0"), box(23.95, 0, 0.014, -5.2, -5.02, 3.92, "#f2ecd0"));

const world = {
  name: "H3 wave 6a: vehicles",
  background: "#0b1018",
  fog: { color: "#0d141f", density: 0.01 },
  look: { mode: "cine", tone: "aces", exposure: 2.1, env: 0.35, ao: { radius: 0.35, intensity: 1 }, bloom: { strength: 0.2, radius: 0.5, threshold: 1.2 }, dof: null, vignette: 0.3 },
  textures: { floorConcrete: { file: "common/floor_concrete.jpg", repeatX: 1, repeatY: 1 } },
  lights: [
    { type: "hemisphere", sky: "#8aa0c8", ground: "#2a2f3a", intensity: 1.15 },
    { id: "key", type: "directional", color: "#ffeedd", intensity: 2.6, pos: [30, 18, 20], target: [12, 0.8, 4], castShadow: true, shadowSize: 4096, shadowRadius: 3, bounds: [-34, 34, 30, -30], far: 90 },
  ],
  fx: {},
  prefabs,
};
const cam = (t0, t1, pos0, look0, pos1 = pos0, look1 = look0, fov = 38) => ({ t0, t1, fov, pos0, pos1, look0, look1, ease: "smoothstep" });
const scene = {
  title: "H3 wave 6a vehicles test",
  duration: DURATION,
  capsuleRadius: 0.2,
  audio: {},
  vehicles: [carA, carB],
  camera: { fov: 38, shots: [
    // the door shuts, the sedan sets off — from the driver's side (the car's left = +x while it faces +z), the door swings out
    cam(0, 2.6, [6.2, 2.3, -13.4], [0.2, 0.9, -8.4], [6.0, 2.4, -12.8], [0.1, 1.0, -7.6], 34),
    // the first turn seen from inside it, through the driver's window (the driver's side faces the turn): the camera
    // stands where the car starts to turn and pans with it — the wheel turns, the hands go with it
    { t0: 2.6, t1: 5.2, fov: 34, frame: { on: "drv", size: 3.2, from: 70, height: 2.9 }, follow: "pan" },
    // high and wide: the S of turns, the hit inside the last one, the stop
    { t0: 5.2, t1: 9.4, fov: 40, frame: { on: ["drv", "z1"], size: "wide", from: 300, height: 9 }, follow: "pan" },
    // B parks in reverse
    cam(9.4, DURATION, [17.5, 5.5, 9.5], [25.4, 0.6, -1.5], [17.8, 5.2, 9.0], [25.0, 0.6, -2.0], 40),
  ] },
  actors,
  contacts,
  shots: [],
};

ensureDir(OUT);
const write = (name, data) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(data, null, 1) + "\n", "utf8");
write("world.json", world);
write("cast.json", cast);
write("scene.json", scene);
console.log(`[H3 WAVE6 VEHICLES] wrote ${OUT} (${DURATION}s, ${Object.keys(actors).length} actors, ${scene.vehicles.length} vehicles; dead one at ${zAt.map((v) => v.toFixed(2))})`);

// --- the seat gate: head under the roof, hands on the rim, knees clear of the rim — every rider, 30 fps
if (process.argv.includes("--probe")) {
  await imp("clips/index.js");
  const { compileSceneTracks, evalTrack, worldJoints } = await imp("motion-track.js");
  const { dimsForRig } = await imp("motion-ik.js");
  const { vehicleGeo } = await imp("vehicle-geo.js");
  const sc = JSON.parse(fs.readFileSync(path.join(OUT, "scene.json"), "utf8"));
  await prepareVehicles(sc, KIT);
  const tracks = compileSceneTracks(sc, Object.entries(cast.actors), (id, cfg) => dimsForRig(RIG, cfg));
  const byId = new Map(sc.vehicles.map((v) => [v.id, v]));
  let bad = 0;
  for (const [id, a] of Object.entries(sc.actors)) {
    const r = a.motion.ride && a.motion.ride[0];
    if (!r) continue;
    const spec = byId.get(r.vehicle), g = vehicleGeo(spec), tr = tracks.get(id), D = tr.dims;
    const W = { head: -Infinity, hand: 0, knee: Infinity };
    for (let f = 0; f <= DURATION * 30; f++) {
      const t = f / 30;
      const F = V.vehicleFrame(spec, t), qi = F.quat.clone().invert();
      const loc = (w) => w.clone().sub(F.pos).applyQuaternion(qi).multiplyScalar(1 / F.scale);
      const J = worldJoints(tr, evalTrack(tr, t));
      const roofIn = g.bbox.max[1] - 0.05;
      W.head = Math.max(W.head, loc(J.headP).y + (D.headR * D.scale) / F.scale - roofIn);
      for (const [limb, pt] of (a.motion.reach || []).map((x) => [x.limb, x.target.point])) {
        const want = V.vehicleLocalPoint(spec, pt, t, F.at), got = loc(J[limb === "handL" ? "haLP" : "haRP"]);
        W.hand = Math.max(W.hand, want.distanceTo(got) * F.scale);
      }
      if (g.wheel && r.seat === "seat_driver") {
        for (const k of ["knLP", "knRP"]) {
          const kp = loc(J[k]);
          for (let d = 0; d < 360; d += 6) {
            const rp = V.vehicleLocalPoint(spec, `wheel@${d}`, t, F.at);
            W.knee = Math.min(W.knee, rp.distanceTo(kp) - (D.limbR * D.scale) / F.scale - 0.015);
          }
        }
      }
    }
    const flags = [W.head > 0.005 && "HEAD_ROOF", W.hand > 0.02 && "HAND_OFF", W.knee < -0.012 && "KNEE_RIM"].filter(Boolean);
    bad += flags.length;
    console.log(`  ${id.padEnd(4)} ${r.vehicle}/${r.seat}: head vs roof ${(W.head * 100).toFixed(1)} cm · hand gap ${(W.hand * 100).toFixed(1)} cm` + (W.knee < Infinity ? ` · knee to rim ${(W.knee * 100).toFixed(1)} cm` : "") + (flags.length ? `  ${flags.join(" ")}` : "  ok"));
  }
  console.log(`[H3 WAVE6 SEAT GATE] ${bad ? bad + " problem(s)" : "clean"}`);
  if (bad) process.exitCode = 1;
}
