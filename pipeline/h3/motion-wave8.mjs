// Generate the Wave 8 scene and clip reviews for the standard H3 pipeline.
import path from "node:path";
import { reviewStages } from "./wave8-review.mjs";
import { ensureDir, ROOT, writeJson } from "../lib/common.mjs";
import { descentAt, descentMotion } from "../../channel/h3/engine/motion-descent.js";

const actor = { height: 1, expr: "focused", jacket: "#d45829", trousers: "#273745", shoes: "#22323a", hair: "crop", hairColor: "#342222" };
const friend = { ...actor, height: 0.97, jacket: "#167578", hair: "bob" };
const cam = (t0, t1, pos0, look0, pos1 = pos0, look1 = look0, fov = 39) =>
  ({ t0, t1, pos0, look0, pos1, look1, fov, ease: "linear" });
const box = (pos, size, color) => ({ type: "wall_box", pos, size, color });
const floor = { type: "floor_plane", pos: [0, 0, 0], size: [120, 160], tex: "floorConcrete", repeat: [24, 32], color: "#657782" };
const pool = { type: "water", id: "pool", pos: [0, 0, 4], level: 0, size: [10, 22], depth: 3.2,
  opacity: 0.52, surfaceCss: "rgba(24,132,149,0.78)", rim: true };
const lanes = [-3, 0, 3].map(x => box([x, -3.17, 4], [0.16, 0.018, 21.8], "#225065"));
const swimmer = (x, segs, actions = []) => ({ motion: { start: { pos: [x, 0], yaw: 0 },
  segs: segs.map(([t0, style, z, arrive, fade]) => ({ t0, clip: "swim_" + style, water: 0, fade: fade ?? 0.43,
    ...(z == null ? {} : { to: [x, z], arrive }) })), actions } });
const action = (clip, t0, t1) => ({ clip, t0, t1 });
function water() {
  const swimmers = {
    you: swimmer(-1.25, [[0, "crawl", 4.2, 3], [3, "stop"], [4, "dive", null, null, 1.12],
      [5.2, "glide", 7.2, 7.35], [7.35, "surface", null, null, 1.04], [8.43, "tread"]]),
    ally: swimmer(1.25, [[0, "back", 3.4, 3.2], [3.2, "side", 5.4, 5.9], [5.9, "breast", 7.7, 8.6], [8.6, "rest"]]),
  };
  return { title: "Swimming and diving", duration: 10, actors: swimmers, prefabs: [pool, ...lanes],
    cameras: [cam(0, 3.95, [2.1, 3.2, 4.9], [0, 0, 0.6], [2.1, 3.2, 8.9], [0, 0, 4.6]),
      cam(3.95, 7.38, [-4.25, -0.61, 5.6], [-1.25, -0.55, 4.6], [-4.25, -0.85, 8.7], [-1.25, -1, 7.5]),
      cam(7.38, 10, [-2.35, 0.72, 10.4], [-1.25, -0.28, 7.4], [-1.6, 0.49, 9.85], [-1.25, -0.05, 7.4])] };
}
function road() {
  const duration = 8, vehicle = "car";
  const car = { id: vehicle, model: { id: "car", variant: "sedan", seed: 3 }, curve: true, ease: "brake", round: 5,
    path: [{ t: 0, pos: [0, -8] }, { t: 3.2, pos: [0, 6] }, { t: 5.8, pos: [4, 13] }, { t: 7.1, pos: [4, 17] }] };
  const rider = (seat, clip, actions) => ({ motion: { start: { pos: [0, 0], yaw: 0 }, segs: [{ t0: 0, clip }], actions,
    ride: [{ t0: 0, t1: duration, vehicle, seat, fade: 0, fadeOut: 0 }] } });
  const you = rider("seat_driver", "sit_drive", [action("drive_mirror_l", 0.35, 1.73), action("drive_shift", 2.2, 3.61),
    action("drive_swerve_r", 4.05, 5.42), action("drive_brace", 6.36, 7.72)]);
  you.motion.reach = ["L", "R"].map(s => ({ t0: 0, t1: duration, limb: "hand" + s,
    target: { vehicle, point: "wheel_" + s.toLowerCase() }, fade: 0, fadeOut: 0, hand: "grip" }));
  const ally = rider("seat_front", "sit_ride", [action("ride_turn_back", 0.3, 2.44), action("ride_handle", 3.8, 6.2), action("ride_lurch", 6.45, 7.83)]);
  const shot = (t0, t1, rig, extra = {}) => ({ t0, t1, frame: { vehicle, rig, ...extra }, fov: 64 });
  const marks = Array.from({ length: 19 }, (_, i) => box([-2.1, 0.012, -14 + i * 2.4], [0.12, 0.02, 1.28], "#f8da95"));
  return { title: "Driver and passenger", duration, vehicles: [car], actors: { you, ally }, prefabs: [floor, ...marks],
    cameras: [shot(0, 2, "dash", { lookAt: "driver", aimOffset: [0, -0.09, 0] }),
      { ...shot(2, 4.9, "backseat", { lookAt: "driver", aimOffset: [-0.19, -0.38, 0.34], offset: [0, -0.06, 0.21] }), beat: "Driver's hand leaves the wheel and returns" },
      { ...shot(4.9, 6.05, "chase", { from: 36, dist: 5, height: 2.2 }), beat: "Clearing the bend", fov: 42 },
      shot(6.05, 8, "dash", { lookAt: "driver", aimOffset: [0, -0.04, 0], offset: [-0.07, 0, 0] })] };
}
function air() {
  const p = { open: 1.86, land: 6.45, height: 17.2, drift: [1.1, 3.5] };
  const you = { motion: descentMotion(p, { pos: [-1.2, -3.5], yaw: 0 }) };
  const ally = { motion: descentMotion({ ...p, open: 2.25, land: 7.03, shape: "round", landing: "hard_land" }, { pos: [5.6, -5.5], yaw: 0 }) };
  const follow = (t0, t1, d, h, wide = false) => {
    const at = t => {
      const a = descentAt(p, t), x = -1.2 + a.drift * 1.1 + (wide ? 3.2 : 0), z = -3.5 + a.drift * 3.5;
      return [[x + d * 0.33, a.y + h + 0.54, z + d], [x, a.y + h, z]];
    };
    return cam(t0, t1, ...at(t0), ...at(t1), 44);
  };
  return { title: "Freefall, opening and touchdown", duration: 9.3, actors: { you, ally },
    prefabs: [floor, ...[-5, 11].map(x => box([x, 0.21, -7], [0.38, 0.42, 25], "#dbc595"))],
    cameras: [follow(0, 1.86, 5.4, 1.98), follow(1.86, 3.15, 9.4, 2.2),
      follow(3.15, 6.5, 11.1, 2.8, true), follow(6.5, 9.3, 4.7, 1.16)] };
}
function context() {
  const you = swimmer(0, [[0, "tread"], [2.75, "panic"], [5, "rest"]],
    [action("scan_horizon", 0.1, 2.7), action("wipe_water", 0.47, 1.9), action("signal_help", 2.79, 5.07), action("water_breath", 5.21, 6.95)]);
  return { title: "Treading water and signalling", duration: 7, actors: { you }, prefabs: [pool, ...lanes],
    cameras: [cam(0, 3, [1.4, 0.69, 2.09], [0, 0, 0], [0.7, 0.45, 2.21], [0, 0, 0]),
      cam(3, 7, [-1.3, 1.25, 2.8], [0, -0.11, 0], [-0.81, 0.6, 2.43], [0, -0.06, 0])] };
}

function rescue() {
  const you = swimmer(-0.32, [[0, "tow", 3.9, 6.5], [6.5, "tread", null, null, 0.85]]);
  const ally = swimmer(0.32, [[0, "float", 3.9, 6.5], [6.5, "rest", null, null, 0.85]]);
  you.motion.reach = [
    { t0: 0, t1: 6.42, fade: 0, fadeOut: 0.42, limb: "handR", hand: "grip", target: { actor: "ally", point: "shoulderL" } },
    { t0: 7.18, t1: 9.3, fade: 0.55, fadeOut: 0, limb: "handR", hand: "grip", target: [-0.83, 0.08, 4.05] },
  ];
  return { title: "Partner tow and dock contact", duration: 9, actors: { you, ally },
    prefabs: [pool, ...lanes, box([-1.83, -0.03, 4.56], [2, 0.18, 1.82], "#bb8755")],
    cameras: [cam(0, 7.25, [1.8, 3.36, 0.2], [0, 0, 0.4], [1.8, 3.36, 4.1], [0, 0, 4.2]),
      cam(7.25, 9, [2, 1.25, 5.4], [0, 0, 4.06])] };
}

function stage(id, { title, duration, actors, prefabs, cameras, vehicles = [] }) {
  const dir = path.join(ROOT, "episodes", "_h3_wave8_" + id);
  ensureDir(dir);
  writeJson(path.join(dir, "cast.json"), { rig: "d", actors: actors.ally ? { you: actor, ally: friend } : { you: actor } });
  writeJson(path.join(dir, "scene.json"), { title, duration, actors, vehicles, audio: {}, camera: { fov: 39, shots: cameras }, contacts: [], shots: [] });
  writeJson(path.join(dir, "world.json"), { name: title, prefabs, background: "#acd4df", fx: {},
    textures: { floorConcrete: { file: "common/floor_concrete.jpg", repeatX: 1, repeatY: 1 } },
    lights: [{ type: "hemisphere", sky: "#daeefe", ground: "#a5b3c1", intensity: 1.51 },
      { type: "directional", id: "sun", pos: [9, 21, 12], target: [0, 0, 1], color: "#ffead5", intensity: 2.56, castShadow: true, shadowSize: 2048, bounds: [-24, 24, 24, -24], far: 80 }] });
}

const jobs = Object.entries({ water, road, air, context, rescue, ...reviewStages({ floor, pool }) }), start = performance.now();
const log = (level, step, message) => {
  const color = { INFO: "36", STEP: "1;34", OK: "32", ERROR: "1;31" }[level];
  const line = new Date().toISOString() + " [" + level + "] [STEP:" + step + "] " + message;
  console.info(process.stdout.isTTY ? "\x1b[" + color + "m" + line + "\x1b[0m" : line);
};
let done = 0;
log("INFO", "start", "H3 Wave 8 · local JSON · " + jobs.length + " stages · serial · no browser or profiles");
for (const [id, build] of jobs) {
  try { stage(id, build()); done++; log("STEP", id, done + "/" + jobs.length + " stages written"); }
  catch (error) { log("ERROR", id, error.message); process.exitCode = 1; }
}
log(done === jobs.length ? "OK" : "ERROR", "summary", "total=" + jobs.length + " success=" + done + " failed=" + (jobs.length - done) + " skipped=0 retries=0 ms=" + Math.round(performance.now() - start));
