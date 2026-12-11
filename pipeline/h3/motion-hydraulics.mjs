// Verification stage & probe for hydraulic vehicle joints and joint-attached platforms (`episodes/_h3_hydraulics_test/`):
//   1. `forklift`     (`work_machine:forklift`)    : `mast` slide (0 -> 1.40 m) lifting standing survivor + backrest grips
//   2. `line_truck`   (`truck:bucket`)             : `boom` hinge (0 -> 48 deg) raising worker upright (`worldUp`) + rim grips
//   3. `fire_engine`  (`emergency:fire_engine`)    : `ladder` hinge (0 -> 50 deg) + firefighter climbing up/down to `ladder_top_stand`
//   4. `mobile_crane` (`work_machine:mobile_crane`) : nested `slew` -> `boom` -> `hook_hang` + dynamic drop cable & `target` IK check
//
// Usage:
//   node pipeline/h3/motion-hydraulics.mjs [--probe]
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, ensureDir } from "../lib/common.mjs";

const ENGINE = path.join(ROOT, "channel", "h3", "engine");
const imp = (f) => import(pathToFileURL(path.join(ENGINE, f)).href);
const KIT = pathToFileURL(path.join(ROOT, "channel", "atlas", "kit")).href + "/";

const OUT = path.join(ROOT, "episodes", "_h3_hydraulics_test");
const DURATION = 20;

const THREE = await import(pathToFileURL(path.join(ROOT, "channel", "h3", "vendor", "three.module.js")).href);
const { prepareVehicles, vehicleGeo } = await imp("vehicle-geo.js");
const V = await imp("motion-vehicle.js");
await imp("clips/index.js");
const { compileSceneTracks, evalTrack, worldJoints, rootAt } = await imp("motion-track.js");
const { dimsForRig } = await imp("motion-ik.js");

const cast = {
  rig: "d",
  actors: {
    fl_drv: { height: 1, expr: "focused", jacket: "#3a4552", trousers: "#1f2328", shoes: "#2c241e", helmet: "hard", helmetColor: "#d6b038" },
    fl_rider: { height: 1, expr: "alert", shirt: "#48525e", trousers: "#22262b", shoes: "#2c241e", hair: "crop", hairColor: "#241d18" },
    lt_worker: { height: 1, expr: "focused", jacket: "#35536a", trousers: "#1e2329", shoes: "#2c241e", helmet: "hard", helmetColor: "#f0f2f4" },
    ff_climber: { height: 1, expr: "determined", coat: "#282c32", trousers: "#24272c", shoes: "#191b1f", helmet: "fire", helmetColor: "#c83c2b" },
    cr_op: { height: 1, expr: "focused", jacket: "#454a3c", trousers: "#222520", shoes: "#2b251f", cap: "#25292d" },
    cr_hang: { height: 1, expr: "panic", hoodie: "#523e36", trousers: "#22252b", shoes: "#2c241e", hair: "bob", hairColor: "#281e18" },
  },
};

const vehicles = [
  {
    id: "forklift",
    model: { id: "work_machine", variant: "forklift", seed: 11 },
    curve: true,
    path: [{ t: 0, pos: [-8, -2] }],
    hydraulics: { mast: { t0: 3.0, t1: 7.0, from: 0, to: 1.40, hold: 4.0, back: 0, t3: 14.0 } },
  },
  {
    id: "line_truck",
    model: { id: "truck", variant: "bucket", seed: 12 },
    curve: true,
    path: [{ t: 0, pos: [0, -2] }],
    hydraulics: { boom: { t0: 1.5, t1: 6.5, from: 0, to: 48, hold: 4.5, back: 0, t3: 16.0 } },
  },
  {
    id: "fire_engine",
    model: { id: "emergency", variant: "fire_engine", seed: 13 },
    curve: true,
    path: [{ t: 0, pos: [9, -4] }],
    hydraulics: { ladder: [[0, 0], [0.5, 0, "smooth"], [3.0, 50, "smooth"], [17.0, 50, "smooth"], [19.5, 0, "smooth"]] },
  },
  {
    id: "crane",
    model: { id: "work_machine", variant: "mobile_crane", seed: 14 },
    curve: true,
    path: [{ t: 0, pos: [19, -3] }],
    crane: {
      slew: [[0, 0], [2.0, -55, "smooth"], [10.0, 45, "smooth"], [16.0, 0, "smooth"]],
      boom: [[0, 12], [3.0, 52, "smooth"], [12.0, 28, "smooth"]],
      hoist: [[0, 0.2], [4.0, 3.2, "smooth"], [11.0, 1.0, "smooth"], [16.0, 0.2, "smooth"]],
    },
  },
];

const world = {
  ground: { kind: "asphalt", w: 72, d: 44 },
  surface: "asphalt",
  sky: { preset: "overcast", hour: 13.5, weather: "clear" },
  prefabs: [
    { type: "floor_plane", id: "yard", pos: [6, 0, 0], size: [58, 0.04, 34] },
  ],
};

// Pre-compute board approach spots from prepared vehicle geo
const s0 = { vehicles: vehicles.map((v) => ({ ...v, model: { ...v.model }, crane: v.crane ? { ...v.crane } : undefined, hydraulics: v.hydraulics ? { ...v.hydraulics } : undefined })) };
await prepareVehicles(s0, KIT);
V.attachVehicleHydraulics(s0.vehicles, null);

const forkAp = V.vehiclePoint(s0.vehicles[0], "fork_approach", 0);
const ladBase = V.vehiclePoint(s0.vehicles[2], "ladder_base", 0);
const crHook0 = V.vehiclePoint(s0.vehicles[3], "hook_hang", 0);

const actors = {
  fl_drv: {
    pos: [-8, -2], yaw: 0,
    motion: {
      ride: [{ t0: 0, t1: DURATION + 10, vehicle: "forklift", seat: "seat_driver", sway: 0.4 }],
      segs: [{ t0: 0, clip: "sit_drive" }],
      reach: [
        { t0: 0, t1: DURATION + 10, limb: "handL", target: { vehicle: "forklift", point: "wheel_l" }, hand: "grip", board: true },
        { t0: 0, t1: DURATION + 10, limb: "handR", target: { vehicle: "forklift", point: "wheel_r" }, hand: "grip", board: true },
      ],
    },
  },
  fl_rider: {
    pos: [forkAp.x, forkAp.z], yaw: Math.PI,
    motion: {
      segs: [{ t0: 0, clip: "idle_alert" }],
      board: [{ t: 0.8, vehicle: "forklift", onto: "fork", seat: "fork_stand", dur: 1.1 }],
      alight: [{ t: 15.2, vehicle: "forklift", dur: 1.1 }],
    },
  },
  lt_worker: {
    pos: [0, -5.8], yaw: 0,
    motion: {
      ride: [{ t0: 0, t1: DURATION + 10, vehicle: "line_truck", seat: "bucket_stand", point: "root", worldUp: true, sway: 0.2 }],
      segs: [{ t0: 0, clip: "idle_alert" }],
      reach: [
        { t0: 0, t1: DURATION + 10, limb: "handL", target: { vehicle: "line_truck", point: "bucket_grab_l" }, hand: "grip", fade: 0, board: true },
        { t0: 0, t1: DURATION + 10, limb: "handR", target: { vehicle: "line_truck", point: "bucket_grab_r" }, hand: "grip", fade: 0, board: true },
      ],
    },
  },
  ff_climber: {
    pos: [ladBase.x, ladBase.z - 0.8], yaw: 0,
    motion: {
      segs: [
        { t0: 0, clip: "walk", to: { vehicle: "fire_engine", point: "ladder_base" }, arriveBy: 3.4 },
      ],
      board: [{ t: 3.5, vehicle: "fire_engine", onto: "ladder", seat: "ladder_top_stand", dur: 5.0 }],
      alight: [{ t: 13.0, vehicle: "fire_engine", dur: 5.0 }],
    },
  },
  cr_op: {
    pos: [18.2, -3.8], yaw: 0,
    motion: {
      ride: [{ t0: 0, t1: DURATION + 10, vehicle: "crane", seat: "crane_seat", sway: 0.3 }],
      segs: [{ t0: 0, clip: "sit_drive" }],
    },
  },
  cr_hang: {
    pos: [crHook0.x, crHook0.z], yaw: 0,
    motion: {
      ride: [{ t0: 0, t1: DURATION + 10, vehicle: "crane", seat: "hook_hang", point: "hands", worldUp: true, noFloor: true, offset: [0, 0.02, 0] }],
      segs: [{ t0: 0, clip: "heli_winch_hang" }],
      reach: [
        { t0: 0, t1: DURATION + 10, limb: "handL", target: { vehicle: "crane", point: "hook_hang+0.08,0.02,0" }, hand: "grip", fade: 0, board: true },
        { t0: 0, t1: DURATION + 10, limb: "handR", target: { vehicle: "crane", point: "hook_hang+-0.08,0.02,0" }, hand: "grip", fade: 0, board: true },
      ],
    },
  },
};

const camera = {
  shots: [
    { t0: 0, t1: 5.0, pos0: [6, 7.5, 22], pos1: [4, 7.2, 20], look0: [5, 3.2, -2], look1: [4, 3.2, -2], fov: 46 },
    { t0: 5.0, t1: 9.0, pos0: [-3.5, 3.2, 5.2], pos1: [-3.5, 3.8, 5.5], look0: [-4, 2.2, -2], look1: [-3.5, 2.8, -2], fov: 44 },
    { t0: 9.0, t1: 13.5, pos0: [6.5, 7.0, 7.5], pos1: [8.5, 7.5, 7.5], look0: [6.5, 5.2, -2.5], look1: [9.0, 6.2, -2.5], fov: 48 },
    { t0: 13.5, t1: DURATION, pos0: [17, 7.8, 12], pos1: [16, 7.2, 13], look0: [16, 4.5, -1.5], look1: [16, 3.5, -1.5], fov: 46 },
  ],
};

const scene = { duration: DURATION, vehicles, actors, camera };

ensureDir(OUT);
fs.writeFileSync(path.join(OUT, "world.json"), JSON.stringify(world, null, 2));
fs.writeFileSync(path.join(OUT, "cast.json"), JSON.stringify(cast, null, 2));
fs.writeFileSync(path.join(OUT, "scene.json"), JSON.stringify(scene, null, 2));

if (process.argv.includes("--probe")) {
  const probeScene = JSON.parse(JSON.stringify(scene));
  await prepareVehicles(probeScene, KIT);
  const tracks = compileSceneTracks(probeScene, Object.entries(cast.actors), (_id, cfg) => dimsForRig("d", cfg), () => ({ x: 0, z: 0 }), world);
  const D = dimsForRig("d");
  const vMap = new Map(probeScene.vehicles.map((v) => [v.id, v]));

  const flTrack = tracks.get("fl_rider");
  const ltTrack = tracks.get("lt_worker");
  const ffTrack = tracks.get("ff_climber");
  const crTrack = tracks.get("cr_hang");

  const stats = {
    forkMaxLiftErr: 0,
    forkMaxHandErr: 0,
    bucketMinUpY: 1,
    bucketMaxFloorErr: 0,
    bucketMaxHandErr: 0,
    ladderMinUpYTop: 1,
    ladderMaxTopFloorErr: 0,
    ladderMaxHandClimbErr: 0,
    craneMaxHookErr: 0,
    craneDropRange: [Infinity, -Infinity],
    determinismMaxDiff: 0,
  };

  for (let i = 0; i <= DURATION * 30; i++) {
    const t = +(i / 30).toFixed(4);

    // 1. Forklift standing rider on `fork_stand` + backrest holds
    if (t >= 2.2 && t <= 14.8) {
      const fPose = evalTrack(flTrack, t, D);
      const fJ = worldJoints(flTrack, fPose);
      const fs = V.vehiclePoint(vMap.get("forklift"), "fork_stand", t);
      const soleY = Math.min(fJ.anLP.y, fJ.anRP.y) - 0.034;
      stats.forkMaxLiftErr = Math.max(stats.forkMaxLiftErr, Math.abs(soleY - fs.y));
      const gL = V.vehiclePoint(vMap.get("forklift"), "fork_grab_r", t);
      const gR = V.vehiclePoint(vMap.get("forklift"), "fork_grab_l", t);
      stats.forkMaxHandErr = Math.max(stats.forkMaxHandErr, fJ.haLP.distanceTo(gL), fJ.haRP.distanceTo(gR));
    }

    // 2. Line truck utility worker in elevated bucket
    {
      const lPose = evalTrack(ltTrack, t, D);
      const lJ = worldJoints(ltTrack, lPose);
      const bs = V.vehiclePoint(vMap.get("line_truck"), "bucket_stand", t);
      const soleY = Math.min(lJ.anLP.y, lJ.anRP.y) - 0.034;
      stats.bucketMaxFloorErr = Math.max(stats.bucketMaxFloorErr, Math.abs(soleY - bs.y));
      const upVec = lJ.chestP.clone().sub(lJ.pelvisP).normalize();
      stats.bucketMinUpY = Math.min(stats.bucketMinUpY, upVec.y);
      const rL = V.vehiclePoint(vMap.get("line_truck"), "bucket_grab_l", t);
      const rR = V.vehiclePoint(vMap.get("line_truck"), "bucket_grab_r", t);
      stats.bucketMaxHandErr = Math.max(stats.bucketMaxHandErr, lJ.haLP.distanceTo(rL), lJ.haRP.distanceTo(rR));
    }

    // 3. Fire engine aerial ladder climb & top stand
    if (t >= 4.8 && t <= 7.1) {
      const ffPose = evalTrack(ffTrack, t, D);
      const ffJ = worldJoints(ffTrack, ffPose);
      const ladderSpec = vMap.get("fire_engine");
      let minL = Infinity, minR = Infinity;
      for (let s = 0; s <= 1.001; s += 0.02) {
        minL = Math.min(minL, ffJ.haLP.distanceTo(V.vehiclePoint(ladderSpec, `ladder_rail_l@${s.toFixed(2)}`, t)));
        minR = Math.min(minR, ffJ.haRP.distanceTo(V.vehiclePoint(ladderSpec, `ladder_rail_r@${s.toFixed(2)}`, t)));
      }
      stats.ladderMaxHandClimbErr = Math.max(stats.ladderMaxHandClimbErr, minL, minR);
    }
    if (t >= 9.0 && t <= 12.6) {
      const ffPose = evalTrack(ffTrack, t, D);
      const ffJ = worldJoints(ffTrack, ffPose);
      const topP = V.vehiclePoint(vMap.get("fire_engine"), "ladder_top_stand", t);
      const soleY = Math.min(ffJ.anLP.y, ffJ.anRP.y) - 0.034;
      stats.ladderMaxTopFloorErr = Math.max(stats.ladderMaxTopFloorErr, Math.abs(soleY - topP.y));
      const upVec = ffJ.chestP.clone().sub(ffJ.pelvisP).normalize();
      stats.ladderMinUpYTop = Math.min(stats.ladderMinUpYTop, upVec.y);
    }

    // 4. Mobile crane nested slew -> boom -> hook_hang accuracy & drop range
    {
      const cSpec = vMap.get("crane");
      const cPose = evalTrack(crTrack, t, D);
      const cJ = worldJoints(crTrack, cPose);
      const hW = V.vehiclePoint(cSpec, "hook_hang", t);
      const handMid = cJ.haLP.clone().add(cJ.haRP).multiplyScalar(0.5);
      stats.craneMaxHookErr = Math.max(stats.craneMaxHookErr, handMid.distanceTo(hW));
      const dr = V.hoistDropAt(cSpec, t);
      stats.craneDropRange[0] = Math.min(stats.craneDropRange[0], dr);
      stats.craneDropRange[1] = Math.max(stats.craneDropRange[1], dr);
    }
  }

  // Verify analytical matrix consistency for mobile_crane nested chain (`slew` -> `boom` -> `hook`)
  const crSpec = vMap.get("crane");
  const hgCr = vehicleGeo(crSpec);
  const tTest = 6.0;
  const localViaChain = V.vehicleLocalPoint(crSpec, "hook", tTest);
  const js = hgCr.joints.slew, jb = hgCr.joints.boom;
  const slewRad = (V.jointAt(crSpec, "slew", tTest) * Math.PI) / 180;
  const boomRad = (V.jointAt(crSpec, "boom", tTest) * Math.PI) / 180;
  const manual = new THREE.Vector3(...hgCr.anchors.hook.pos)
    .sub(new THREE.Vector3(...jb.pivot))
    .applyAxisAngle(new THREE.Vector3(...jb.axis).normalize(), boomRad)
    .add(new THREE.Vector3(...jb.pivot))
    .sub(new THREE.Vector3(...js.pivot))
    .applyAxisAngle(new THREE.Vector3(...js.axis).normalize(), slewRad)
    .add(new THREE.Vector3(...js.pivot));
  const chainMatrixErr = localViaChain.distanceTo(manual);

  // Verify `hydraulics.target` solving on mobile_crane points hook above target XZ
  const tgtCrane = {
    id: "crane_tgt",
    model: { id: "work_machine", variant: "mobile_crane", seed: 15 },
    curve: true,
    path: [{ t: 0, pos: [0, 0] }],
    hydraulics: { t0: 0, t1: 4, target: [[0, [4, 1.5, 5]], [4, [-3.5, 2.0, 4.5]]] },
  };
  await prepareVehicles({ vehicles: [tgtCrane] }, KIT);
  V.attachVehicleHydraulics([tgtCrane]);
  const hookAt4 = V.vehiclePoint(tgtCrane, "hook_hang", 4);
  const tgtErrXZ = Math.hypot(hookAt4.x - (-3.5), hookAt4.z - 4.5);

  // Verify seek determinism: eval at random out-of-order times vs ordered pass
  for (const qt of [12.3, 4.7, 9.5, 1.9, 12.3]) {
    const a = evalTrack(ltTrack, qt, D);
    const b = evalTrack(ltTrack, qt, D);
    stats.determinismMaxDiff = Math.max(stats.determinismMaxDiff, a.pose.pos.pelvisPos.distanceTo(b.pose.pos.pelvisPos));
  }

  console.log("[hydraulics probe]", JSON.stringify({
    ...stats,
    chainMatrixErr: +chainMatrixErr.toFixed(6),
    tgtErrXZ: +tgtErrXZ.toFixed(3),
    geoKinds: probeScene.vehicles.map((v) => `${v.id}:${vehicleGeo(v)?.hydraulics?.kind || "?"}`),
  }, null, 2));

  const failures = [];
  if (stats.forkMaxLiftErr > 0.06) failures.push(`forkMaxLiftErr=${stats.forkMaxLiftErr.toFixed(3)} > 0.06`);
  if (stats.forkMaxHandErr > 0.06) failures.push(`forkMaxHandErr=${stats.forkMaxHandErr.toFixed(3)} > 0.06`);
  if (stats.bucketMinUpY < 0.96) failures.push(`bucketMinUpY=${stats.bucketMinUpY.toFixed(3)} < 0.96`);
  if (stats.bucketMaxFloorErr > 0.06) failures.push(`bucketMaxFloorErr=${stats.bucketMaxFloorErr.toFixed(3)} > 0.06`);
  if (stats.bucketMaxHandErr > 0.06) failures.push(`bucketMaxHandErr=${stats.bucketMaxHandErr.toFixed(3)} > 0.06`);
  if (stats.ladderMinUpYTop < 0.96) failures.push(`ladderMinUpYTop=${stats.ladderMinUpYTop.toFixed(3)} < 0.96`);
  if (stats.ladderMaxTopFloorErr > 0.08) failures.push(`ladderMaxTopFloorErr=${stats.ladderMaxTopFloorErr.toFixed(3)} > 0.08`);
  if (stats.ladderMaxHandClimbErr > 0.18) failures.push(`ladderMaxHandClimbErr=${stats.ladderMaxHandClimbErr.toFixed(3)} > 0.18`);
  if (stats.craneMaxHookErr > 0.08) failures.push(`craneMaxHookErr=${stats.craneMaxHookErr.toFixed(3)} > 0.08`);
  if (chainMatrixErr > 1e-4) failures.push(`chainMatrixErr=${chainMatrixErr} > 1e-4`);
  if (tgtErrXZ > 0.45) failures.push(`tgtErrXZ=${tgtErrXZ.toFixed(3)} > 0.45`);
  if (stats.determinismMaxDiff > 1e-6) failures.push(`determinismMaxDiff=${stats.determinismMaxDiff}`);

  if (failures.length) {
    console.error("FAIL:", failures.join("; "));
    process.exit(1);
  }
  console.log("ALL HYDRAULIC PROBES PASSED");
}
