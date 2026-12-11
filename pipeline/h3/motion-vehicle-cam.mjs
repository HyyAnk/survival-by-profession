// Writes & probes the H3 In-Vehicle & Vehicle-Tracking Camera Rig test stage `episodes/_h3_vehicle_cam_test/`:
//   - Tests `backseat` (over-the-shoulder through windscreen), `windscreen`, `dash`, `wheel`, and `chase` arc tracking
//   - Verifies both `+X` driver side (`car`) and `-X` driver side (`pickup`) with Sobel toon outlines through clear glass
//   - Tests unified `createVehicleLights` (`lights: true`) + auto-foley vehicle cues
//   node pipeline/h3/motion-vehicle-cam.mjs [--probe]
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import * as THREE from "../../channel/h3/vendor/three.module.js";
import { ROOT, ensureDir } from "../lib/common.mjs";

const ENGINE = path.join(ROOT, "channel", "h3", "engine");
const imp = (f) => import(pathToFileURL(path.join(ENGINE, f)).href);
const KIT = pathToFileURL(path.join(ROOT, "channel", "atlas", "kit")).href + "/";

const OUT = path.join(ROOT, "episodes", "_h3_vehicle_cam_test");
const DURATION = 20.0;
const RIG = "d";

const cast = {
  rig: RIG,
  actors: {
    drv: { height: 1, expr: "focused", jacket: "#2c3c4e", trousers: "#1a1f26", shoes: "#222222", cap: "#1c2430" },
    pas: { height: 0.98, expr: "calm", hoodie: "#8c4232", trousers: "#1f232a", shoes: "#2c241e", hair: "crop", hairColor: "#28221e" },
    drv2: { height: 1, expr: "focused", coat: "#3b4e3c", trousers: "#1c2026", shoes: "#25201a", beanie: "#c9822b" },
    z1: { zombie: true, height: 1, expr: "dead_snarl", shirt: "#888070", trousers: "#2b3344", shoes: "#403228" },
  },
};

const carA = {
  id: "carA",
  model: { id: "car", variant: "sedan", seed: 3 },
  curve: true,
  ease: "smooth",
  round: 5.5,
  lights: true,
  path: [
    { t: 0, pos: [0, -14] },
    { t: 3.6, pos: [0, 4] },
    { t: 7.4, pos: [12, 12] },
    { t: 11.8, pos: [20, 26] },
    { t: 16.5, pos: [16, 42] },
  ],
};

const pickupB = {
  id: "pickupB",
  model: { id: "pickup", variant: "crew_cab", seed: 2 },
  curve: true,
  ease: "smooth",
  round: 4.5,
  lights: true,
  path: [
    { t: 0, pos: [-8, -10] },
    { t: 16.0, pos: [-8, -10] },
    { t: 20.0, pos: [-14, 6] },
  ],
};

const actors = {
  drv: {
    motion: {
      start: { pos: [0, 0], yaw: 0 },
      segs: [{ t0: 0, clip: "sit_drive" }],
      ride: [{ t0: 0, t1: DURATION, vehicle: "carA", seat: "seat_driver", fade: 0, fadeOut: 0 }],
      reach: [
        { t0: 0, t1: DURATION, limb: "handL", target: { vehicle: "carA", point: "wheel_l" }, fade: 0, fadeOut: 0, hand: "grip" },
        { t0: 0, t1: DURATION, limb: "handR", target: { vehicle: "carA", point: "wheel_r" }, fade: 0, fadeOut: 0, hand: "grip" },
      ],
    },
  },
  pas: {
    motion: {
      start: { pos: [0, 0], yaw: 0 },
      segs: [{ t0: 0, clip: "sit_ride" }],
      ride: [{ t0: 0, t1: DURATION, vehicle: "carA", seat: "seat_front", fade: 0, fadeOut: 0 }],
    },
  },
  drv2: {
    motion: {
      start: { pos: [0, 0], yaw: 0 },
      segs: [{ t0: 0, clip: "sit_drive" }],
      ride: [{ t0: 0, t1: DURATION, vehicle: "pickupB", seat: "seat_driver", fade: 0, fadeOut: 0 }],
    },
  },
  z1: {
    motion: {
      start: { pos: [8.5, 9.5], yaw: -1.8 },
      segs: [{ t0: 0, clip: "z_shamble", to: [12.5, 11.2], arrive: 8.5 }],
    },
  },
};

const prefabs = [
  { type: "floor_plane", pos: [4, 0, 14], size: [120, 120], color: "#50565f" },
];
for (let z = -16; z < 46; z += 4) {
  prefabs.push({ type: "wall_box", pos: [0, 0.008, z], size: [0.14, 0.016, 1.8], color: "#dfd8bc" });
}
for (const [bx, bz, c] of [[-22, 2, "#8f6f58"], [-22, 18, "#6d7d88"], [22, 4, "#7d7468"], [26, 20, "#5c6b74"], [-22, 28, "#7e6859"]]) {
  prefabs.push({ type: "wall_box", pos: [bx, 3.2, bz], size: [6, 6.4, 8], color: c });
}

const world = {
  name: "H3 In-Vehicle & Tracking Camera Rig Test",
  background: "#8da6bc",
  fog: { color: "#8da6bc", near: 38, far: 110 },
  lights: [
    { type: "hemisphere", sky: "#cfe0ee", ground: "#3c424a", intensity: 1.05 },
    { id: "sun", type: "directional", color: "#fff1d8", intensity: 1.85, pos: [26, 22, -12], target: [6, 1, 12], castShadow: true, shadowSize: 2048, bounds: [-45, 45, 45, -45], far: 120 },
  ],
  prefabs,
};

const scene = {
  title: "H3 Vehicle Camera Rig Showcase",
  duration: DURATION,
  capsuleRadius: 0.2,
  audio: {},
  vehicles: [carA, pickupB],
  camera: {
    fov: 45,
    shots: [
      { t0: 0.0, t1: 4.5, frame: { vehicle: "carA", rig: "backseat" }, lens: "wide", beat: "over driver shoulder out windscreen" },
      { t0: 4.5, t1: 6.0, frame: { vehicle: "carA", rig: "wheel", side: "left" }, lens: 26, beat: "low wheel tracking accent" },
      { t0: 6.0, t1: 10.5, frame: { vehicle: "carA", rig: "windscreen" }, lens: 26, beat: "through windscreen approaching zombie" },
      { t0: 10.5, t1: 14.5, frame: { vehicle: "carA", rig: "dash", lookAt: "driver" }, lens: 28, beat: "dash reverse onto driver" },
      { t0: 14.5, t1: 16.0, frame: { vehicle: "carA", rig: "chase", from: 165, dist: 7.2, height: 2.3 }, move: { from: 132, dist: 6.2, height: 1.9 }, beat: "vehicle chase arc" },
      { t0: 16.0, t1: DURATION, frame: { vehicle: "pickupB", rig: "backseat" }, lens: "wide", beat: "pickup -X driver over-the-shoulder" },
    ],
  },
  actors,
  contacts: [],
  shots: [],
};

ensureDir(OUT);
const write = (name, data) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(data, null, 2) + "\n", "utf8");
write("world.json", world);
write("cast.json", cast);
write("scene.json", scene);
console.log(`[H3 VEHICLE CAM] wrote ${OUT} (${DURATION}s, ${scene.camera.shots.length} shots, 2 vehicles)`);

if (process.argv.includes("--probe")) {
  await imp("clips/index.js");
  const { prepareVehicles, vehicleGeo } = await imp("vehicle-geo.js");
  const V = await imp("motion-vehicle.js");
  const { resolveVehicleCamera, isInteriorVehicleShot } = await imp("vehicle-cam.js");
  const { compileSceneTracks, evalTrack, worldJoints } = await imp("motion-track.js");
  const { dimsForRig } = await imp("motion-ik.js");
  const { validateH3Episode } = await import(pathToFileURL(path.join(ROOT, "pipeline", "h3", "validate.mjs")).href);
  const { analyzeH3Foley } = await import(pathToFileURL(path.join(ROOT, "pipeline", "h3", "fx-foley.mjs")).href);

  const sc = JSON.parse(fs.readFileSync(path.join(OUT, "scene.json"), "utf8"));
  await prepareVehicles(sc, KIT);
  const vMap = new Map(sc.vehicles.map((v) => [v.id, v]));
  const tracks = compileSceneTracks(sc, Object.entries(cast.actors), (id, cfg) => dimsForRig(RIG, cfg), null, world);

  let bad = 0;
  for (let si = 0; si < sc.camera.shots.length; si++) {
    const sh = sc.camera.shots[si];
    const spec = vMap.get(sh.frame.vehicle);
    const g = vehicleGeo(spec);
    const scVeh = V.vehicleScale(spec);
    let minHeadClear = Infinity, maxJump = 0, prevPos = null;
    let outOfCab = 0;

    for (let t = sh.t0; t <= sh.t1 - 0.02; t += 1 / 30) {
      const cam = resolveVehicleCamera(sh, t, vMap, null, 45);
      if (!cam || cam.pos.some((n) => !Number.isFinite(n)) || cam.look.some((n) => !Number.isFinite(n))) {
        console.error(`  [FAIL] shot ${si} (${sh.frame.rig}) NaN/null at t=${t.toFixed(2)}`);
        bad++;
        break;
      }
      if (prevPos) maxJump = Math.max(maxJump, Math.hypot(cam.pos[0] - prevPos[0], cam.pos[1] - prevPos[1], cam.pos[2] - prevPos[2]));
      prevPos = cam.pos;

      if (isInteriorVehicleShot(sh)) {
        const F = V.vehicleFrame(spec, t);
        const loc = new THREE.Vector3(...cam.pos).sub(F.pos).applyQuaternion(F.quat.clone().invert()).divideScalar(scVeh);
        if (Math.abs(loc.x) > g.halfW - 0.08 || loc.y < 0.35 || loc.y > g.bbox.max[1] - 0.04 || loc.z > g.front - 0.1 || loc.z < -g.back + 0.1) {
          outOfCab++;
        }
        const drvId = sh.frame.vehicle === "carA" ? "drv" : "drv2";
        const wj = worldJoints(tracks.get(drvId), evalTrack(tracks.get(drvId), t));
        if (wj?.headP) {
          minHeadClear = Math.min(minHeadClear, Math.hypot(cam.pos[0] - wj.headP.x, cam.pos[1] - wj.headP.y, cam.pos[2] - wj.headP.z));
        }
      }
    }
    if (outOfCab > 0) { console.error(`  [FAIL] shot ${si} (${sh.frame.rig}) exited cabin bounds (${outOfCab} samples)`); bad++; }
    if (isInteriorVehicleShot(sh) && minHeadClear < 0.32) { console.error(`  [FAIL] shot ${si} (${sh.frame.rig}) too close to driver head (${(minHeadClear * 100).toFixed(1)} cm)`); bad++; }
    console.log(`  shot ${si} [${sh.frame.vehicle}:${sh.frame.rig}] maxStep=${(maxJump * 100).toFixed(1)}cm/f` + (isInteriorVehicleShot(sh) ? ` headClear=${(minHeadClear * 100).toFixed(1)}cm outCab=${outOfCab}` : ""));
  }

  const vr = await validateH3Episode(OUT);
  if (!vr.ok) {
    for (const e of vr.errors) console.error("  [VALIDATE ERR]", e);
    bad++;
  } else {
    console.log(`  validate PASS (${vr.warnings.length} warnings)`);
    for (const w of vr.warnings) console.log(`    warn: ${w}`);
  }

  const fol = await analyzeH3Foley({ epDir: OUT, world, cast, scene: sc, duration: DURATION });
  console.log(`  fx-foley cues=${fol.cues.length} (${Object.entries(fol.stats.byKind || {}).map(([k, v]) => `${k}:${v}`).join(", ")})`);

  if (bad > 0) process.exit(1);
  console.log("[H3 VEHICLE CAM PROBE] ALL CLEAN");
}
