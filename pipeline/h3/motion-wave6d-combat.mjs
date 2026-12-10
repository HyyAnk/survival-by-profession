// Wave 6d test stage & gate: vehicle-attached combat (`episodes/_h3_wave6d_combat/`).
// Exercises all 3 rows of Wave 6d in one deterministic scene:
//   Row 45 (blows from seat):
//     - hero on motorbike `bike1`: `ride_strike_over` (right), `ride_kick` auto-mirrored `_l` (left), left hand keeps grip
//   Row 46 (shooting from seat / window / bed / hatch / crossbow):
//     - hero 1H pistol from bike bars (`bike_pistol_aim`)
//     - `bike2` cruiser: `gun2` fires `pillion_longgun_aim` ahead while `drv2` auto-ducks (`bike_duck`)
//     - `bike3` motorbike: `xbow` aims & cocks crossbow (`xbow_aim_seat`, `xbow_span_seat`)
//     - `sedan`: `cdrv` (`car_window_aim_l`) & `cpas` (`car_window_aim_r`) fire out opposite side windows
//     - `pickup`: `bedguy` fires rifle over cab (`bed_shoot_aim`)
//     - `mil`: `hg` shoots from armor roof hatch (`hatch_gunner`, `hatch_gunner_aim`)
//   Row 47 (run-down, crowd crush & plow_shove):
//     - `bike1` grazes `z_bk` & `crowd2`: ALWAYS flings aside, NEVER crushes flat
//     - `mil` runs over `z_flat` (wheel bump + crushed flat) & plows through `crowd1` (crush + throw)
//     - `mil` executes `plow_shove` against `stalled` sedan across the road
//
// Usage:
//   node pipeline/h3/motion-wave6d-combat.mjs [--probe] [--verbose]
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, ensureDir } from "../lib/common.mjs";

const ENGINE = path.join(ROOT, "channel", "h3", "engine");
const imp = (f) => import(pathToFileURL(path.join(ENGINE, f)).href);
const KIT = pathToFileURL(path.join(ROOT, "channel", "atlas", "kit")).href + "/";

const OUT = path.join(ROOT, "episodes", "_h3_wave6d_combat");
const DURATION = 16;
const RIG = "d";

const { prepareVehicles, vehicleGeo } = await imp("vehicle-geo.js");
const V = await imp("motion-vehicle.js");
const { compileCrowds } = await imp("crowd-sim.js");
await imp("clips/index.js");
const { compileSceneTracks, evalTrack, worldJoints, rootAt } = await imp("motion-track.js");
const { dimsForRig } = await imp("motion-ik.js");

const cast = {
  rig: RIG,
  actors: {
    hero: { height: 1, expr: "focused", jacket: "#2c343f", trousers: "#1b1d22", shoes: "#352820", helmet: "motorcycle", helmetColor: "#1d222b", melee: "bat", pistol: true },
    drv2: { height: 1, expr: "focused", jacket: "#3a352f", trousers: "#1c1e23", shoes: "#3b2f27", helmet: "motorcycle", helmetColor: "#502822" },
    gun2: { height: 1, expr: "focused", coat: "#344038", trousers: "#1c1e23", shoes: "#3b2f27", longGun: "shotgun", hair: "crop", hairColor: "#1c1816" },
    xbow: { height: 1, expr: "focused", hoodie: "#3e463a", trousers: "#22252a", shoes: "#3b2f27", crossbow: true, cap: "#25292d" },
    cdrv: { height: 1, expr: "focused", shirt: "#424a54", trousers: "#1f2126", shoes: "#2c241e", pistol: true, hair: "crop", hairColor: "#24201c" },
    cpas: { height: 1, expr: "focused", jacket: "#523e36", trousers: "#202228", shoes: "#2c241e", pistol: true, hair: "bob", hairColor: "#2e241e" },
    bedguy: { height: 1, expr: "focused", jacket: "#4b4b38", trousers: "#24262c", shoes: "#3b2f27", longGun: "rifle", cap: "#2b2d22" },
    hg: { height: 1, expr: "focused", shirt: "#353d33", trousers: "#252a23", shoes: "#1e1f22", longGun: "rifle", helmet: "tactical", helmetColor: "#2f362c" },
    z_b1: { zombie: true, height: 1, shirt: "#4c5347", trousers: "#2a2d27" },
    z_b2: { zombie: true, height: 1, shirt: "#464d42", trousers: "#262822" },
    z_bk: { zombie: true, height: 1, shirt: "#50574a", trousers: "#2d2f29" },
    z_p1: { zombie: true, height: 1, shirt: "#485044", trousers: "#242721" },
    z_xb1: { zombie: true, height: 1, shirt: "#4e5548", trousers: "#2a2d26" },
    z_w1: { zombie: true, height: 1, shirt: "#434a3f", trousers: "#232520" },
    z_w2: { zombie: true, height: 1, shirt: "#4c5247", trousers: "#282a24" },
    z_cab1: { zombie: true, height: 1, shirt: "#474e43", trousers: "#252722" },
    z_hg1: { zombie: true, height: 1, shirt: "#4b5246", trousers: "#272923" },
    z_flat: { zombie: true, height: 1, shirt: "#444b40", trousers: "#22241f" },
  },
};

const vehicles = [
  { id: "bike1", model: { id: "motorbike", variant: "sport", seed: 1 }, curve: true, path: [{ t: 0, pos: [-2.4, -14] }, { t: 2.2, pos: [-2.4, -14] }, { t: 14, pos: [-2.4, 24] }] },
  { id: "bike2", model: { id: "motorbike", variant: "cruiser", seed: 2 }, curve: true, path: [{ t: 0, pos: [2.4, -14] }, { t: 14, pos: [2.4, 22] }] },
  { id: "bike3", model: { id: "motorbike", variant: "sport", seed: 4 }, curve: true, path: [{ t: 0, pos: [6.2, -13] }, { t: 14, pos: [6.2, 20] }] },
  { id: "sedan", model: { id: "car", variant: "sedan", seed: 3 }, curve: true, path: [{ t: 0, pos: [-7.2, -15] }, { t: 14, pos: [-7.2, 22] }] },
  { id: "pickup", model: { id: "pickup", seed: 5 }, curve: true, path: [{ t: 0, pos: [-12.2, -15] }, { t: 14, pos: [-12.2, 20] }] },
  { id: "mil", model: { id: "military", seed: 6 }, curve: true, crush: true, shoves: [{ target: "stalled" }], path: [{ t: 0, pos: [11.5, -16] }, { t: 15, pos: [11.5, 22] }] },
  { id: "stalled", model: { id: "car", variant: "sedan", seed: 7 }, curve: true, yaw: 1.28, path: [{ t: 0, pos: [11.9, 10.5] }] },
];

const world = {
  ground: { kind: "asphalt", w: 60, d: 70 },
  surface: "asphalt",
  sky: { preset: "overcast", hour: 15.5, weather: "clear" },
  prefabs: [
    { type: "floor_plane", id: "main_road", pos: [0, 0, 0], size: [32, 0.04, 65] },
  ],
};

const s0 = { vehicles: vehicles.map((v) => ({ ...v, model: { ...v.model } })) };
await prepareVehicles(s0, KIT);
const m1Spot = V.vehiclePoint(s0.vehicles[0], "mount_l", 0);
const heroStart = [m1Spot.x + 1.0, m1Spot.z - 0.6];

const bikeReach = (vid) => [
  { t0: 0, t1: 80, limb: "handL", target: { vehicle: vid, point: "grip_bar_l" }, hand: "grip", board: true },
  { t0: 0, t1: 80, limb: "handR", target: { vehicle: vid, point: "grip_bar_r" }, hand: "grip", board: true },
  { t0: 0, t1: 80, limb: "footL", target: { vehicle: vid, point: "foot_l" }, board: true },
  { t0: 0, t1: 80, limb: "footR", target: { vehicle: vid, point: "foot_r" }, board: true },
];
const carDriverReach = (vid) => [
  { t0: 0, t1: 80, limb: "handL", target: { vehicle: vid, point: "wheel_l" }, hand: "grip", board: true },
  { t0: 0, t1: 80, limb: "handR", target: { vehicle: vid, point: "wheel_r" }, hand: "grip", board: true },
];

const actors = {
  hero: {
    motion: {
      start: { pos: heroStart, yaw: Math.atan2(m1Spot.x - heroStart[0], m1Spot.z - heroStart[1]) },
      segs: [{ t0: 0, clip: "idle_alert" }, { t0: 0.08, clip: "walk", to: { vehicle: "bike1", point: "mount_l" }, arrive: 0.78, fade: 0.2 }],
      board: [{ t: 0.8, vehicle: "bike1" }],
      upper: [{ t0: 9.6, clip: "bike_pistol_aim", fade: 0.35 }, { t0: 12.6, clip: null, fade: 0.35 }],
      aim: [{ t0: 9.6, t1: 12.4, fade: 0.35, target: [-3.9, 1.35, 16.5] }],
    },
  },
  drv2: {
    motion: {
      start: { pos: [2.4, -14], yaw: 0 },
      ride: [{ t0: 0, vehicle: "bike2", seat: "seat_driver", point: "pelvis", offset: [0, 0.05, 0.05] }],
      segs: [{ t0: 0, clip: "bike_ride" }],
      reach: bikeReach("bike2"),
    },
  },
  gun2: {
    motion: {
      start: { pos: [2.4, -14.3], yaw: 0 },
      ride: [{ t0: 0, vehicle: "bike2", seat: "seat_pillion", point: "pelvis", offset: [0, 0.05, 0.05] }],
      segs: [{ t0: 0, clip: "pillion_ride" }],
      upper: [{ t0: 0, clip: "longgun_ready", fade: 0, stance: true }, { t0: 3.4, clip: "pillion_longgun_aim", fade: 0.22 }, { t0: 6.4, clip: "longgun_ready", fade: 0.25, stance: true }],
      aim: [{ t0: 3.5, t1: 6.2, target: { actor: "z_p1", point: "head" } }],
    },
  },
  xbow: {
    motion: {
      start: { pos: [6.2, -13], yaw: 0 },
      ride: [{ t0: 0, vehicle: "bike3", seat: "seat_driver", point: "pelvis", offset: [0, 0.05, 0.05] }],
      segs: [{ t0: 0, clip: "bike_ride" }],
      upper: [
        { t0: 0, clip: "xbow_aim_seat", fade: 0.2 },
        { t0: 5.5, clip: "xbow_span_seat", fade: 0.18 },
        { t0: 7.2, clip: "xbow_aim_seat", fade: 0.22 },
      ],
      aim: [{ t0: 2.2, t1: 5.2, target: { actor: "z_xb1", point: "head" } }],
    },
  },
  cdrv: {
    motion: {
      start: { pos: [-7.2, -15], yaw: 0 },
      ride: [{ t0: 0, vehicle: "sedan", seat: "seat_driver", sway: 1 }],
      segs: [{ t0: 0, clip: "sit_drive" }],
      reach: carDriverReach("sedan"),
      upper: [{ t0: 3.8, clip: "car_window_aim_l", fade: 0.35 }, { t0: 7.4, clip: null, fade: 0.35 }],
      aim: [{ t0: 3.9, t1: 7.2, fade: 0.35, target: { actor: "z_w1", point: "head" } }],
    },
  },
  cpas: {
    motion: {
      start: { pos: [-7.2, -15], yaw: 0 },
      ride: [{ t0: 0, vehicle: "sedan", seat: "seat_front", sway: 1 }],
      segs: [{ t0: 0, clip: "sit_ride" }],
      upper: [{ t0: 4.1, clip: "car_window_aim_r", fade: 0.35 }, { t0: 7.8, clip: null, fade: 0.35 }],
      aim: [{ t0: 4.2, t1: 7.6, fade: 0.35, target: { actor: "z_w2", point: "head" } }],
    },
  },
  bedguy: {
    motion: {
      start: { pos: [-12.2, -16.6], yaw: 0 },
      ride: [{ t0: 0, vehicle: "pickup", seat: "bed" }],
      segs: [{ t0: 0, clip: "stand_ride" }],
      upper: [{ t0: 0, clip: "longgun_ready", fade: 0, stance: true }, { t0: 3.4, clip: "bed_shoot_aim", fade: 0.22 }, { t0: 7.4, clip: "longgun_ready", fade: 0.25, stance: true }],
      aim: [{ t0: 3.5, t1: 7.2, target: { actor: "z_cab1", point: "head" } }],
    },
  },
  hg: {
    motion: {
      start: { pos: [11.5, -16], yaw: 0 },
      ride: [{ t0: 0, vehicle: "mil", seat: "hatch_top", point: "pelvis" }],
      segs: [{ t0: 0, clip: "hatch_gunner" }],
      upper: [{ t0: 0, clip: "longgun_ready", fade: 0, stance: true }, { t0: 2.8, clip: "hatch_gunner_aim", fade: 0.32 }, { t0: 6.4, clip: "longgun_ready", fade: 0.32, stance: true }],
      aim: [{ t0: 2.9, t1: 6.2, fade: 0.3, target: { actor: "z_hg1", point: "head" } }],
    },
  },
  z_b1: { motion: { start: { pos: [-3.55, -2.5], yaw: 1.5 }, segs: [{ t0: 0, clip: "z_idle" }] } },
  z_b2: { motion: { start: { pos: [-1.25, -0.2], yaw: -1.5 }, segs: [{ t0: 0, clip: "z_idle" }] } },
  z_bk: { motion: { start: { pos: [-2.15, 13.5], yaw: 3.1 }, segs: [{ t0: 0, clip: "z_idle" }] } },
  z_p1: { motion: { start: { pos: [2.5, 4.5], yaw: 3.1 }, segs: [{ t0: 0, clip: "z_idle" }] } },
  z_xb1: { motion: { start: { pos: [7.5, -1.0], yaw: -1.3 }, segs: [{ t0: 0, clip: "z_idle" }] } },
  z_w1: { motion: { start: { pos: [-5.1, -1.0], yaw: -1.5 }, segs: [{ t0: 0, clip: "z_idle" }] } },
  z_w2: { motion: { start: { pos: [-9.2, 2.0], yaw: 1.5 }, segs: [{ t0: 0, clip: "z_idle" }] } },
  z_cab1: { motion: { start: { pos: [-12.0, 2.5], yaw: 3.1 }, segs: [{ t0: 0, clip: "z_idle" }] } },
  z_hg1: { motion: { start: { pos: [9.4, -3.5], yaw: 1.2 }, segs: [{ t0: 0, clip: "z_idle" }] } },
  z_flat: { motion: { start: { pos: [11.5, -9.0], yaw: 3.14 }, segs: [{ t0: 0, clip: "z_idle" }] } },
};

const contacts = [
  // Row 45: blows from bike1 seat (right-hand melee bat + left-side kick auto-mirrored!)
  { kind: "attack", t: "meet", from: 4.0, by: "hero", on: "z_b1", move: "ride_strike_over", point: "head", result: "kill" },
  { kind: "attack", t: "meet", from: 6.5, by: "hero", on: "z_b2", move: "ride_kick", point: "chest", result: "knockdown" },
  // Row 47: bike1 grazes z_bk with crush:true -> must fling aside and NEVER crush flat
  { kind: "fall", from: { vehicle: "bike1" }, actor: "z_bk", crush: true, zone: "torso" },
  // Row 47: mil runs over z_flat with crush:true -> must flatten + trigger wheel bump
  { kind: "fall", from: { vehicle: "mil" }, actor: "z_flat", crush: true, zone: "torso" },
  // Row 46: shot hits resolved through ballistics (`scene.ballistics: true`)
  { kind: "fall", t: 4.82, actor: "z_p1", cause: "shot", from: { actor: "gun2" }, gun: "shotgun", zone: "head" },
  { kind: "fall", t: 4.02, actor: "z_xb1", cause: "shot", from: { actor: "xbow" }, gun: "pistol", zone: "head" },
  { kind: "fall", t: 5.22, actor: "z_w1", cause: "shot", from: { actor: "cdrv" }, gun: "pistol", zone: "head" },
  { kind: "fall", t: 5.52, actor: "z_w2", cause: "shot", from: { actor: "cpas" }, gun: "pistol", zone: "head" },
  { kind: "fall", t: 5.62, actor: "z_cab1", cause: "shot", from: { actor: "bedguy" }, gun: "rifle", zone: "head" },
  { kind: "fall", t: 4.62, actor: "z_hg1", cause: "shot", from: { actor: "hg" }, gun: "rifle", zone: "head" },
];

const shots = [
  { t: 4.8, actor: "gun2", target: [2.5, 1.45, 4.5], gun: "shotgun", zone: "head" },
  { t: 4.0, actor: "xbow", target: [7.5, 1.45, -1.0], weapon: "crossbow", gun: "pistol", zone: "head" },
  { t: 5.2, actor: "cdrv", target: [-5.1, 1.45, -1.0], gun: "pistol", zone: "head" },
  { t: 5.5, actor: "cpas", target: [-9.2, 1.45, 2.0], gun: "pistol", zone: "head" },
  { t: 5.6, actor: "bedguy", target: [-12.0, 1.45, 2.5], gun: "rifle", zone: "head" },
  { t: 4.6, actor: "hg", target: [9.4, 1.45, -3.5], gun: "rifle", zone: "head" },
  { t: 10.6, actor: "hero", target: [-3.9, 1.35, 16.5], gun: "pistol" },
];

const crowds = [
  // Horde in path of military armor truck (`mil`) -> crushes under wheels + throws outside corners
  {
    id: "crowd1",
    spawn: { box: [9.8, -3.5, 13.2, 6.0] },
    count: 14,
    pace: "z_wander",
    yaw: 3.14,
    seed: 101,
  },
  // Horde near motorbike `bike1` lane -> bike ALWAYS flings aside, never crushes
  {
    id: "crowd2",
    spawn: { box: [-3.0, 16.0, -1.8, 20.5] },
    count: 6,
    pace: "z_wander",
    yaw: 3.14,
    seed: 202,
  },
];

const scene = {
  duration: DURATION,
  ballistics: true,
  vehicles,
  actors,
  contacts,
  shots,
  crowds,
  camera: {
    shots: [{ t0: 0, t1: DURATION, pos0: [-18, 8.5, -18], pos1: [-16, 8.5, -6], look0: [1, 1.4, 0], look1: [1, 1.4, 8], fov: 50 }],
  },
};

ensureDir(OUT);
fs.writeFileSync(path.join(OUT, "world.json"), JSON.stringify(world, null, 2));
fs.writeFileSync(path.join(OUT, "cast.json"), JSON.stringify(cast, null, 2));
fs.writeFileSync(path.join(OUT, "scene.json"), JSON.stringify(scene, null, 2));

const args = process.argv.slice(2);
const verbose = args.includes("--verbose");
if (args.includes("--probe")) {
  await prepareVehicles(scene, KIT);
  const tracks = compileSceneTracks(scene, Object.entries(cast.actors), (id, cfg) => dimsForRig(RIG, cfg), () => ({ x: 0, z: 0 }), world);
  const sim = compileCrowds({ sceneSpec: scene, world, actorPosFn: (id, tt) => rootAt(tracks.get(id), tt), rootOf: (id, tt) => rootAt(tracks.get(id), tt) });

  const errs = [];
  const check = (cond, msg) => { if (!cond) errs.push(msg); };

  // 1) Row 45: rider strikes expanded, no hit-stop at speed, auto _l mirror on ride_kick, off-hand holds grip
  const f1 = tracks.fight.find((f) => f.by === "hero" && f.on === "z_b1");
  const f2 = tracks.fight.find((f) => f.by === "hero" && f.on === "z_b2");
  check(f1 && f1.move === "ride_strike_over", `expected ride_strike_over on z_b1, got ${f1?.move}`);
  check(f2 && f2.move === "ride_kick_l", `expected ride_kick_l auto-mirror on left zombie z_b2, got ${f2?.move}`);
  check(tracks.fight.every((f) => f.hold === 0), `moving rider must have zero hit-stop (got ${tracks.fight.map((f) => f.hold)})`);
  const heroTr = tracks.get("hero");
  const jStrike = worldJoints(heroTr, evalTrack(heroTr, f1.t));
  const gripL1 = V.vehiclePoint(scene.vehicles[0], "grip_bar_l", f1.t);
  check(jStrike.haLP.distanceTo(gripL1) <= 0.16, `hero left hand slipped off grip during ride_strike_over (${jStrike.haLP.distanceTo(gripL1).toFixed(3)} m)`);

  // Check hero left hand during pistol aim (9.5..11.5) + right hand recovers onto bar at 13.5
  const jAim = worldJoints(heroTr, evalTrack(heroTr, 10.6));
  const gripLAim = V.vehiclePoint(scene.vehicles[0], "grip_bar_l", 10.6);
  check(jAim.haLP.distanceTo(gripLAim) <= 0.16, `hero left hand slipped off grip during bike_pistol_aim (${jAim.haLP.distanceTo(gripLAim).toFixed(3)} m)`);
  const jRec = worldJoints(heroTr, evalTrack(heroTr, 13.5));
  const gripRRec = V.vehiclePoint(scene.vehicles[0], "grip_bar_r", 13.5);
  check(jRec.haRP.distanceTo(gripRRec) <= 0.16, `hero right hand failed to recover grip after aiming (${jRec.haRP.distanceTo(gripRRec).toFixed(3)} m)`);

  // 2) Row 46: pillion longgun auto-ducks driver head lower than riding height & below shooter barrel
  const drvTr = tracks.get("drv2"), gun2Tr = tracks.get("gun2");
  const drvIdle = worldJoints(drvTr, evalTrack(drvTr, 1.5)), drvDuck = worldJoints(drvTr, evalTrack(drvTr, 4.8));
  const gun2Pose = evalTrack(gun2Tr, 4.8), gun2J = worldJoints(gun2Tr, gun2Pose);
  check(drvDuck.headP.y < drvIdle.headP.y - 0.12, `drv2 did not duck cleanly for pillion fire (idle=${drvIdle.headP.y.toFixed(3)}, duck=${drvDuck.headP.y.toFixed(3)})`);
  check(gun2Pose.weapon && gun2J.headP.y > drvDuck.headP.y, `pillion barrel/head should sit above ducked driver head`);

  // Check car window shooters extend outside car halfW, pickup bed muzzle clears cab, hatch gunner above roof
  const cdrvTr = tracks.get("cdrv"), cpasTr = tracks.get("cpas");
  const jcL = worldJoints(cdrvTr, evalTrack(cdrvTr, 5.2)), vcL = V.vehicleAt(scene.vehicles[3], 5.2);
  const jcR = worldJoints(cpasTr, evalTrack(cpasTr, 5.5)), vcR = V.vehicleAt(scene.vehicles[3], 5.5);
  check(jcL.haRP.x - vcL.x > 0.55, `car_window_aim_l hand did not clear left sill (dx=${(jcL.haRP.x - vcL.x).toFixed(3)})`);
  check(vcR.x - jcR.haRP.x > 0.55, `car_window_aim_r hand did not clear right sill (dx=${(vcR.x - jcR.haRP.x).toFixed(3)})`);
  const hgJ = worldJoints(tracks.get("hg"), evalTrack(tracks.get("hg"), 4.6));
  check(hgJ.headP.y > 2.3, `hatch gunner head below roof hatch (${hgJ.headP.y.toFixed(3)})`);

  // Check crossbow weapon on xbow (`pose.n.wpnK`)
  const xbEval = evalTrack(tracks.get("xbow"), 6.2); // during span
  const xbAim = evalTrack(tracks.get("xbow"), 4.0);
  check(xbAim.weapon && xbAim.clip !== "xbow_span_seat", "xbow should aim weapon at 4.0s");
  check(xbEval.pose.n.wpnK < 0.5, `xbow_span_seat should release weapon IK mid-cocking (wpnK=${xbEval.pose.n.wpnK?.toFixed(2)})`);

  // 3) Row 47: bike never flattens, truck crushes + bumps, crowd crush/throw, plow_shove moves stalled car
  const zBk = tracks.get("z_bk"), zFlat = tracks.get("z_flat");
  check(!(zBk.flats && zBk.flats.length), "bike1 must NEVER flatten z_bk");
  check(zFlat.flats && zFlat.flats.length > 0, "mil must flatten z_flat");
  const milBumps = V.vehicleBumps(scene.vehicles[5]);
  check(milBumps.length >= 2, `expected wheel bumps on mil from z_flat + crowd1, got ${milBumps.length}`);
  const c1Hits = sim.vehicleHits.filter((h) => h.vehicle === "mil");
  const c2Hits = sim.vehicleHits.filter((h) => h.vehicle === "bike1");
  check(c1Hits.some((h) => h.kind === "crush"), "mil should crush crowd1 zombies underfoot");
  check(!c2Hits.some((h) => h.kind === "crush"), "bike1 must NEVER crush crowd2 zombies");
  const st0 = V.vehicleAt(scene.vehicles[6], 0), st1 = V.vehicleAt(scene.vehicles[6], DURATION - 0.5);
  const shoveDist = Math.hypot(st1.x - st0.x, st1.z - st0.z);
  const shoveYaw = Math.abs(st1.yaw - st0.yaw);
  check(shoveDist >= 2.0 && shoveYaw >= 0.25, `plow_shove failed to displace stalled sedan (dist=${shoveDist.toFixed(2)}, dyaw=${shoveYaw.toFixed(2)})`);

  if (verbose) {
    console.log("Wave 6d stats:", {
      f1: { move: f1.move, t: +f1.t.toFixed(2) },
      f2: { move: f2.move, t: +f2.t.toFixed(2) },
      duckDrop: +(drvIdle.headP.y - drvDuck.headP.y).toFixed(3),
      milBumps: milBumps.length,
      crowdMilHits: c1Hits.map((h) => h.kind),
      crowdBikeHits: c2Hits.map((h) => h.kind),
      shoveDist: +shoveDist.toFixed(2),
      shoveYaw: +shoveYaw.toFixed(2),
    });
  }
  if (errs.length) {
    console.error("Wave 6d PROBE FAILED:\n - " + errs.join("\n - "));
    process.exit(1);
  }
  console.log("motion-wave6d-combat: PROBE CLEAN (" + OUT + ")");
} else {
  console.log("wrote Wave 6d stage:", OUT);
}
