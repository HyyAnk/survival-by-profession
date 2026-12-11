// Tank & APC Turret Rotation + Barrel Recoil + Track Scroll Stage & Probe (`episodes/_h3_tank_apc_test/`).
// Exercises:
//   - tank1 (military:tank): curved S-turn driving with differential track_l / track_r scroll,
//     rate-limited turret traverse + gun elevation aiming at low & elevated targets,
//     120mm cannon fire (tank_fire) with hydraulic barrel recoil, hull suspension rock,
//     muzzle blast/smoke/dust, and shell impact explosion knocking down zombies.
//   - apc1 (military:apc): idle turret scan, driving + target lock onto moving/standing zombie,
//     rapid 4-round 30mm autocannon burst (apc_fire) with cyclic barrel recoil & tracers.
//   - tank_pivot (military:tank): stationary neutral-steer yaw pivot (track_l == -track_r).
//
// Usage:
//   node pipeline/h3/motion-tank-apc.mjs [--probe]
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, ensureDir, writeJson } from "../lib/common.mjs";

const ENGINE = path.join(ROOT, "channel", "h3", "engine");
const imp = (f) => import(pathToFileURL(path.join(ENGINE, f)).href);
const KIT = pathToFileURL(path.join(ROOT, "channel", "atlas", "kit")).href + "/";

const OUT = path.join(ROOT, "episodes", "_h3_tank_apc_test");
const DURATION = 13.5;

const cast = {
  rig: "d",
  actors: {
    you: { height: 1.0, shirt: "#384136", trousers: "#242a22", shoes: "#1e1f22", helmet: "tactical", helmetColor: "#2e352b", expr: "focused" },
    z1: { zombie: true, height: 1.0, shirt: "#565d50", trousers: "#2b2e28", expr: "dead_snarl" },
    z2: { zombie: true, height: 0.98, shirt: "#4c5347", trousers: "#272a24", expr: "dead_snarl" },
    z3: { zombie: true, height: 1.02, shirt: "#5c6255", trousers: "#2d302a", expr: "dead_snarl" },
    z4: { zombie: true, height: 1.0, shirt: "#4f564a", trousers: "#282b25", expr: "dead_snarl" },
    z5: { zombie: true, height: 0.97, shirt: "#464d42", trousers: "#252822", expr: "dead_snarl" },
  },
};

const vehicles = [
  {
    id: "tank1",
    model: { id: "military", variant: "tank", state: "clean", lights_on: true, seed: 3 },
    curve: true,
    round: 5,
    lights: true,
    crush: true,
    path: [
      { t: 0, pos: [-8, -14] },
      { t: 3.5, pos: [-8, -3] },
      { t: 8.5, pos: [-2, 6] },
      { t: 13.0, pos: [-2, 14] },
    ],
  },
  {
    id: "apc1",
    model: { id: "military", variant: "apc", state: "clean", lights_on: true, seed: 2 },
    curve: true,
    round: 4.5,
    lights: true,
    turret: { scan: { a0: -24, a1: 24, period: 5.0 }, maxRate: 82 },
    path: [
      { t: 0, pos: [6.5, -15] },
      { t: 4.0, pos: [6.5, -5] },
      { t: 9.0, pos: [9.5, 4] },
      { t: 13.0, pos: [9.5, 12] },
    ],
  },
  {
    id: "tank_pivot",
    model: { id: "military", variant: "tank", state: "dirty", lights_on: false, seed: 7 },
    curve: true,
    path: [
      { t: 0, pos: [-16, 0], yaw: 0 },
      { t: 3.0, pos: [-16, 0], yaw: Math.PI / 2 },
    ],
  },
];

const fx = [
  { kind: "tank_fire", vehicle: "tank1", t: 5.5, target: [4.5, 1.0, 4.0], size: 1.35 },
  { kind: "tank_fire", vehicle: "tank1", t: 8.8, target: [-9.5, 4.2, 14.0], size: 1.15 },
  { kind: "apc_fire", vehicle: "apc1", t: 10.5, bursts: 4, rate: 0.16, target: { actor: "z4", dy: 1.0 } },
];

const world = {
  name: "H3 Tank & APC Turret / Recoil / Tracks Test",
  sky: {
    lights: true,
    dome: true,
    ground: true,
    sun: { shadow: true, bounds: 42, size: 2048, center: [0, 0, 0] },
    keys: [{ t: 0, time: "afternoon", weather: "clear" }],
  },
  ground: { kind: "asphalt", w: 70, d: 80 },
  surface: "asphalt",
  prefabs: [
    { type: "floor_plane", id: "road_pad", pos: [0, 0, 0], size: [46, 0.04, 60], color: "#4e5359" },
    { type: "wall_box", id: "target_bunker", pos: [-9.5, 2.2, 14.5], size: [3.2, 4.4, 2.4], color: "#68665f", cast: true },
  ],
};

const actors = {
  you: {
    motion: {
      start: { pos: [-8, -14], yaw: 0 },
      ride: [{ t0: 0, t1: 20, vehicle: "tank1", seat: "seat_driver", sway: 0.6 }],
      segs: [{ t0: 0, clip: "sit_drive" }],
    },
  },
  z1: { motion: { start: { pos: [4.5, 4.0], yaw: -1.4 }, segs: [{ t0: 0, clip: "z_idle" }] } },
  z2: { motion: { start: { pos: [5.2, 4.8], yaw: -1.5 }, segs: [{ t0: 0, clip: "z_idle" }] } },
  z3: { motion: { start: { pos: [3.8, 4.7], yaw: -1.3 }, segs: [{ t0: 0, clip: "z_idle" }] } },
  z4: { motion: { start: { pos: [16.0, 9.5], yaw: -1.8 }, segs: [{ t0: 0, clip: "z_idle" }] } },
  z5: { motion: { start: { pos: [16.5, 10.2], yaw: -1.9 }, segs: [{ t0: 0, clip: "z_idle" }] } },
};

const camera = {
  fov: 48,
  shots: [
    { t0: 0.0, t1: 4.5, frame: { vehicle: "tank1", rig: "quarter", from: 118, dist: 8.6, height: 2.2 } },
    { t0: 4.5, t1: 7.4, frame: { vehicle: "tank1", rig: "side", from: 76, dist: 7.4, height: 2.15 } },
    { t0: 7.4, t1: 9.8, frame: { vehicle: "tank1", rig: "quarter", from: 138, dist: 9.2, height: 2.6 } },
    { t0: 9.8, t1: DURATION, frame: { vehicle: "apc1", rig: "quarter", from: 122, dist: 7.0, height: 2.3 } },
  ],
};

const scene = {
  duration: DURATION,
  surface: "asphalt",
  vehicles,
  fx,
  actors,
  camera,
};

ensureDir(OUT);
writeJson(path.join(OUT, "cast.json"), cast);
writeJson(path.join(OUT, "world.json"), world);
writeJson(path.join(OUT, "scene.json"), scene);
console.log(`Wrote ${OUT}`);

if (process.argv.includes("--probe")) {
  const { prepareVehicles, vehicleGeo } = await imp("vehicle-geo.js");
  const V = await imp("motion-vehicle.js");
  const { expandFx } = await imp("fx-expand.js");
  await imp("clips/index.js");
  const { compileSceneTracks, evalTrack, rootAt } = await imp("motion-track.js");
  const { dimsForRig } = await imp("motion-ik.js");

  const sceneProbe = JSON.parse(JSON.stringify(scene));
  await prepareVehicles(sceneProbe, KIT);
  const entries = Object.entries(cast.actors);
  const tracks = compileSceneTracks(sceneProbe, entries, (id, cfg) => dimsForRig(cfg.rig ?? cast.rig, cfg), null, world);
  const xf = expandFx(sceneProbe.fx, (aid, tt) => (tracks.get(aid) ? rootAt(tracks.get(aid), tt) : null), sceneProbe.vehicles, sceneProbe.actors);

  const tank = sceneProbe.vehicles[0];
  const apc = sceneProbe.vehicles[1];
  const piv = sceneProbe.vehicles[2];
  const gTank = vehicleGeo(tank);
  const gApc = vehicleGeo(apc);

  const fails = [];
  const check = (cond, msg) => {
    if (!cond) fails.push(msg);
    else console.log(`  PASS ${msg}`);
  };

  check(!!gTank?.tracks?.track_l && !!gTank?.tracks?.track_r, "tank geo has track_l and track_r scroll metadata");
  check(!!gTank?.gun && !!gApc?.gun, "tank and apc geo have gun recoil cut metadata");

  // 1) Turret traverse & gun elevation (+angle = toward +X / left in vehicle frame)
  const tur0 = V.jointAt(tank, "turret", 0.0);
  const turFire1 = V.jointAt(tank, "turret", 5.5);
  const turFire2 = V.jointAt(tank, "turret", 8.8);
  const gunFire2 = V.jointAt(tank, "gun", 8.8);
  check(Math.abs(tur0) < 5, `tank turret starts near rest (${tur0.toFixed(1)}°)`);
  check(turFire1 > 20, `tank turret slews onto Shot 1 target (${turFire1.toFixed(1)}°)`);
  check(turFire2 < -10 && gunFire2 > 6, `tank turret slews toward Shot 2 (${turFire2.toFixed(1)}°) & gun elevates (${gunFire2.toFixed(1)}°) toward high target`);

  // 2) Barrel recoil & muzzle world sync & hull firing rock
  const recBefore = V.barrelRecoilAt(tank, 5.45);
  const recPeak = V.barrelRecoilAt(tank, 5.545);
  const recAfter = V.barrelRecoilAt(tank, 6.30);
  check(recBefore === 0, `tank barrel recoil before shot is 0 (${recBefore})`);
  check(recPeak > 0.30, `tank barrel kicks back at peak (${recPeak.toFixed(3)} m)`);
  check(recAfter === 0, `tank barrel recovers to 0 after 0.8s (${recAfter})`);

  const mzNoRec = V.vehiclePointPose(tank, "muzzle", 5.49);
  const mzAtRec = V.vehiclePointPose(tank, "muzzle", 5.545);
  check(!!mzNoRec && !!mzAtRec && mzNoRec.pos.distanceTo(mzAtRec.pos) > 0.25, "tank muzzle world pos retracts during recoil");

  const pitchBefore = V.vehicleAt(tank, 5.49).pitch;
  const pitchKick = V.vehicleAt(tank, 5.60).pitch;
  check(Math.abs(pitchKick - pitchBefore) > 0.006, `tank hull suspension rocks on 120mm fire (dPitch=${(pitchKick - pitchBefore).toFixed(4)})`);

  // 3) APC autocannon burst cyclic recoil & turret tracking
  const apcTurAtFire = V.jointAt(apc, "turret", 10.5);
  const apcRec1 = V.barrelRecoilAt(apc, 10.525);
  const apcRecGap = V.barrelRecoilAt(apc, 10.65);
  const apcRec2 = V.barrelRecoilAt(apc, 10.685);
  check(apcTurAtFire > 20, `apc turret tracks z4 actor (${apcTurAtFire.toFixed(1)}°)`);
  check(apcRec1 > 0.08 && apcRecGap < 0.05 && apcRec2 > 0.08, `apc 30mm autocannon cycles recoil across burst (${apcRec1.toFixed(3)} -> ${apcRecGap.toFixed(3)} -> ${apcRec2.toFixed(3)})`);

  // 4) Differential track scroll & neutral-steer pivot
  const tL = V.jointAt(tank, "track_l", 7.5);
  const tR = V.jointAt(tank, "track_r", 7.5);
  check(tL > 10 && tR > 10 && Math.abs(tL - tR) > 1.2, `tank tracks scroll differentially through turn (L=${tL.toFixed(2)} m, R=${tR.toFixed(2)} m)`);

  const pL = V.jointAt(piv, "track_l", 3.0);
  const pR = V.jointAt(piv, "track_r", 3.0);
  check(pL > 1.5 && pR < -1.5 && Math.abs(pL + pR) < 0.1, `tank stationary pivot counter-rotates tracks (L=${pL.toFixed(2)} m, R=${pR.toFixed(2)} m)`);

  // 5) Shell impact explosions & zombie kills
  const exps = xf.fx.filter((e) => e.kind === "explosion");
  check(exps.length >= 2, `expanded ${exps.length} shell impact explosions from tank/apc fire`);
  const z1Down = evalTrack(tracks.get("z1"), 8.5);
  check(z1Down.groundK > 0.5 && (tracks.get("z1")?.burns?.length || 0) > 0, "z1 killed & burnt by tank 120mm blast impact");

  if (fails.length) {
    console.error(`\nPROBE FAILED (${fails.length}):\n - ${fails.join("\n - ")}`);
    process.exit(1);
  }
  console.log("\nALL TANK/APC PROBE CHECKS PASSED");
}
