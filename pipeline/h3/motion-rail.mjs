// Writes & probes the H3 Rail / Train Engine test stage `episodes/_h3_rail_test/`:
//   - Curved S-track 3D rail spline + ballast + sleepers + twin steel rails + station platform (y = 1.02 m) + 2.8 m viaduct climb
//   - 3-car coupled commuter train (`consist: { cars: 3, gap: 0.38, tailCab: true }`) with headlights & articulated gangway bellows
//   - Arrives & brakes into station -> timeline doors open safely -> passengers board Car 1 & Car 2 -> doors close -> departs around S-curve & climbs grade
//   node pipeline/h3/motion-rail.mjs [--probe]
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import * as THREE from "../../channel/h3/vendor/three.module.js";
import { ROOT, ensureDir } from "../lib/common.mjs";

const ENGINE = path.join(ROOT, "channel", "h3", "engine");
const imp = (f) => import(pathToFileURL(path.join(ENGINE, f)).href);
const KIT = pathToFileURL(path.join(ROOT, "channel", "atlas", "kit")).href + "/";

const OUT = path.join(ROOT, "episodes", "_h3_rail_test");
const DURATION = 22.0;
const RIG = "d";

const cast = {
  rig: RIG,
  actors: {
    drv: { height: 1, expr: "focused", jacket: "#26384d", trousers: "#1a1f26", shoes: "#222222", cap: "#1c2838" },
    p1: { height: 1, expr: "focused", hoodie: "#9c4332", trousers: "#22262e", shoes: "#3b2f27", beanie: "#d9822b" },
    p2: { height: 0.98, expr: "calm", coat: "#3b5949", trousers: "#20242c", shoes: "#2f2722", hair: "crop", hairColor: "#28221e" },
    p3: { height: 1.01, expr: "calm", jacket: "#4b435a", trousers: "#1d2026", shoes: "#2c241e", hair: "bob", hairColor: "#3a2a20" },
  },
};

const rails = [
  {
    id: "mainline",
    style: "commuter",
    round: 28,
    catenary: true,
    points: [
      [-18, 0, -90],
      [-18, 0, -25],
      [0, 0, 35],
      [18, 0, 95],
      [34, 2.8, 165],
      [42, 3.2, 230],
    ],
    platforms: [
      { s0: 76, s1: 146, side: "l", width: 4.2, height: 1.02 },
    ],
  },
];

const train1 = {
  id: "train1",
  model: { id: "train", variant: "commuter", cab: true, seed: 2 },
  rail: "mainline",
  lights: true,
  consist: { cars: 3, gap: 0.38, tailCab: true },
  ease: "smooth",
  horns: [11.9],
  path: [
    { t: 0, s: 78 },
    { t: 4.5, s: 132, stop: true },
    { t: 12.2, s: 132, stop: true },
    { t: 22.0, s: 226 },
  ],
  stops: [
    { tArrive: 4.5, tDepart: 12.2, side: "l", doors: ["l1", "l2"], openDelay: 0.35, closeBefore: 0.55, openDur: 0.85, closeDur: 0.85 },
  ],
};

// Precompute platform spots at t = 5.4 s & 5.9 s for clean walk-up targets
const preScene = { rails, vehicles: [JSON.parse(JSON.stringify(train1))] };
await imp("clips/index.js");
const { prepareVehicles } = await imp("vehicle-geo.js");
await prepareVehicles(preScene, KIT);
const V = await imp("motion-vehicle.js");

const p1Plat = V.vehiclePoint(preScene.vehicles[0], "platform_l1", 5.4);
const p2Plat = V.vehiclePoint(preScene.vehicles[1], "platform_l2", 5.9);
const p1Start = [p1Plat.x - 2.2, p1Plat.z - 1.4];
const p2Start = [p2Plat.x - 2.0, p2Plat.z - 1.2];

const world = {
  name: "H3 Rail & Multi-Car Train Engine Showcase",
  background: "#cadbe6",
  fog: { color: "#cadbe6", near: 75, far: 240 },
  look: {
    mode: "cine",
    tone: "aces",
    exposure: 1.75,
    env: 0.4,
    ao: { radius: 0.35, intensity: 0.85 },
    bloom: { strength: 0.16, radius: 0.45, threshold: 1.25 },
    dof: null,
    vignette: 0.22,
  },
  lights: [
    { type: "hemisphere", sky: "#d6e9f4", ground: "#3c424a", intensity: 1.15 },
    {
      id: "sun",
      type: "directional",
      color: "#fff2dc",
      intensity: 2.3,
      pos: [45, 36, -20],
      target: [0, 1.5, 45],
      castShadow: true,
      shadowSize: 2048,
      shadowRadius: 2.5,
      bounds: [-65, 65, 65, -65],
      far: 180,
    },
  ],
  prefabs: [
    { type: "floor_plane", pos: [10, -0.22, 65], size: [280, 360], color: "#4e564d" },
  ],
};

const actors = {
  drv: {
    motion: {
      start: { pos: [0, 0], y: 1.06, yaw: 0 },
      segs: [{ t0: 0, clip: "train_sit_ride" }],
      ride: [{ t0: 0, t1: DURATION + 10, vehicle: "train1", seat: "aisle_front", offset: [0, 0.56, 4.4], point: "pelvis" }],
    },
  },
  p1: {
    motion: {
      start: { pos: p1Start, y: 1.02, yaw: 0.6 },
      segs: [
        { t0: 0, clip: "idle_alert" },
        { t0: 2.6, clip: "walk", to: [p1Plat.x, p1Plat.z], arrive: 5.2, fade: 0.25 },
      ],
      board: [{ t: 5.4, vehicle: "train1", door: "l1", pole: true }],
    },
  },
  p2: {
    motion: {
      start: { pos: p2Start, y: 1.02, yaw: 0.5 },
      segs: [
        { t0: 0, clip: "idle_alert" },
        { t0: 3.1, clip: "walk", to: [p2Plat.x, p2Plat.z], arrive: 5.7, fade: 0.25 },
      ],
      board: [{ t: 5.9, vehicle: "train1_car2", door: "l2", pole: true }],
    },
  },
  p3: {
    motion: {
      start: { pos: [0, 0], y: 1.06, yaw: 0 },
      segs: [{ t0: 0, clip: "train_stand_pole" }],
      ride: [{ t0: 0, t1: DURATION + 10, vehicle: "train1_car3", seat: "door_spot_l1", offset: [0.35, 0, 0.55], point: "root" }],
      reach: [{ t0: 0, t1: DURATION + 10, limb: "handR", target: { vehicle: "train1_car3", point: "pole_0" }, fade: 0.1, hand: "grip", lean: 0.45 }],
    },
  },
};

const scene = {
  title: "H3 Rail Engine Test",
  duration: DURATION,
  capsuleRadius: 0.2,
  audio: {},
  rails,
  vehicles: [train1],
  camera: {
    fov: 42,
    shots: [
      // 1) Train braking smoothly along curved track into station platform
      { t0: 0, t1: 5.0, fov: 44, pos0: [-22, 4.8, 10], pos1: [-20, 4.2, 22], look0: [-6, 1.8, 28], look1: [-2, 1.8, 38], ease: "smoothstep" },
      // 2) Timeline doors slide open & passengers board Car 1 & Car 2
      { t0: 5.0, t1: 12.2, fov: 42, pos0: [-15.5, 3.2, 34], pos1: [-15.0, 3.0, 26], look0: [-4.5, 1.9, 36], look1: [-6.5, 1.9, 26], ease: "smoothstep" },
      // 3) Doors shut, train accelerates out — 3 coupled cars & bellows flexing through S-curve & up viaduct grade
      { t0: 12.2, t1: DURATION, fov: 46, pos0: [-10, 8.5, 22], pos1: [8, 10.5, 72], look0: [3, 2.0, 42], look1: [20, 2.8, 92], ease: "smoothstep" },
    ],
  },
  actors,
  contacts: [],
  shots: [],
};

ensureDir(OUT);
const write = (name, data) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(data, null, 1) + "\n", "utf8");
write("world.json", world);
write("cast.json", cast);
write("scene.json", scene);
console.log(`[H3 RAIL] wrote ${OUT} (${DURATION}s, ${Object.keys(actors).length} actors, 3-car consist)`);

if (process.argv.includes("--probe")) {
  const R = await imp("rail.js");
  const { compileSceneTracks, evalTrack, worldJoints } = await imp("motion-track.js");
  const { dimsForRig } = await imp("motion-ik.js");

  const sc = JSON.parse(fs.readFileSync(path.join(OUT, "scene.json"), "utf8"));
  await prepareVehicles(sc, KIT);
  const VS = new Map(sc.vehicles.map((v) => [v.id, v]));
  const tracks = compileSceneTracks(sc, Object.entries(cast.actors), (id, cfg) => dimsForRig(RIG, cfg), null, world);

  let bad = 0;
  // 1) Bogie-on-rail precision across all 3 cars & full timeline
  for (const cid of ["train1", "train1_car2", "train1_car3"]) {
    const v = VS.get(cid);
    const { vehicleGeo } = await imp("vehicle-geo.js");
    const g = vehicleGeo(v);
    let maxBogieErr = 0, maxGapErr = 0;
    for (let f = 0; f <= DURATION * 15; f++) {
      const t = f / 15;
      const F = V.vehicleFrame(v, t);
      const r = F.at;
      const bf = new THREE.Vector3(0, 0, g.rail.bogieF).multiplyScalar(F.scale).applyQuaternion(F.quat).add(F.pos);
      const br = new THREE.Vector3(0, 0, g.rail.bogieR).multiplyScalar(F.scale).applyQuaternion(F.quat).add(F.pos);
      const sf = R.sampleRail(r.spline, r.s + g.rail.bogieF * (v.flip ? -1 : 1));
      const sr = R.sampleRail(r.spline, r.s + g.rail.bogieR * (v.flip ? -1 : 1));
      const df = Math.hypot(bf.x - sf.x, bf.y - sf.y, bf.z - sf.z);
      const dr = Math.hypot(br.x - sr.x, br.y - sr.y, br.z - sr.z);
      maxBogieErr = Math.max(maxBogieErr, df, dr);
    }
    const ok = maxBogieErr < 0.025;
    if (!ok) bad++;
    console.log(`  ${cid.padEnd(12)} bogieErr=${(maxBogieErr * 100).toFixed(2)} cm ${ok ? "ok" : "FAIL_BOGIE"}`);
    void maxGapErr;
  }

  // 2) Inter-car coupler separation & articulation curve check
  const c1 = VS.get("train1"), c2 = VS.get("train1_car2"), c3 = VS.get("train1_car3");
  let minGap = Infinity, maxGap = -Infinity, maxBellowsAngle = 0;
  for (let f = 0; f <= DURATION * 15; f++) {
    const t = f / 15;
    const F1 = V.vehicleFrame(c1, t), F2 = V.vehicleFrame(c2, t), F3 = V.vehicleFrame(c3, t);
    const r1 = new THREE.Vector3(0, 1.5, -9.64).applyQuaternion(F1.quat).add(F1.pos);
    const f2 = new THREE.Vector3(0, 1.5, 9.64).applyQuaternion(F2.quat).add(F2.pos);
    const d12 = r1.distanceTo(f2);
    minGap = Math.min(minGap, d12);
    maxGap = Math.max(maxGap, d12);
    const ang = Math.abs(Math.atan2(Math.sin(F1.at.yaw - F2.at.yaw), Math.cos(F1.at.yaw - F2.at.yaw))) * 180 / Math.PI;
    const f3Yaw = c3.flip ? F3.at.yaw + Math.PI : F3.at.yaw;
    const ang23 = Math.abs(Math.atan2(Math.sin(F2.at.yaw - f3Yaw), Math.cos(F2.at.yaw - f3Yaw))) * 180 / Math.PI;
    maxBellowsAngle = Math.max(maxBellowsAngle, ang, ang23);
  }
  const gapOk = minGap > 0.35 && maxGap < 1.8 && maxBellowsAngle > 1.5;
  if (!gapOk) bad++;
  console.log(`  consist gap=[${minGap.toFixed(2)}..${maxGap.toFixed(2)}] m · maxCarBend=${maxBellowsAngle.toFixed(1)} deg ${gapOk ? "ok" : "FAIL_CONSIST"}`);

  // 3) Timeline door schedule & speed safety interlock check
  const dMove0 = V.jointAt(c1, "doors_l1", 2.0);
  const dOpen = V.jointAt(c1, "doors_l1", 7.5);
  const dRight = V.jointAt(c1, "doors_r1", 7.5);
  const dMove1 = V.jointAt(c1, "doors_l1", 15.0);
  const doorsOk = dMove0 === 0 && dOpen > 1.1 && dRight === 0 && dMove1 === 0;
  if (!doorsOk) bad++;
  console.log(`  doors l1@2s=${dMove0.toFixed(2)} · l1@7.5s=${dOpen.toFixed(2)} · r1@7.5s=${dRight.toFixed(2)} · l1@15s=${dMove1.toFixed(2)} ${doorsOk ? "ok" : "FAIL_DOORS"}`);

  // 4) Passenger pole reach & car floor elevation check
  for (const id of ["p1", "p2", "p3"]) {
    const tr = tracks.get(id);
    let maxReachGap = 0, gapAt = "", minAnkle = Infinity, maxAnkle = -Infinity;
    const reaches = (tr.reach || []).filter((r) => r.target?.vehicle);
    for (let f = 0; f <= DURATION * 30; f++) {
      const t = f / 30;
      const J = worldJoints(tr, evalTrack(tr, t));
      minAnkle = Math.min(minAnkle, J.anLP.y, J.anRP.y);
      maxAnkle = Math.max(maxAnkle, J.anLP.y, J.anRP.y);
      for (const r of reaches) {
        if (t < r.t0 + r.fade || t > r.t1 - (r.fadeOut || 0)) continue;
        const want = V.vehiclePoint(VS.get(r.target.vehicle), r.target.point, t);
        const got = J[r.limb === "handL" ? "haLP" : "haRP"];
        const d = want.distanceTo(got);
        if (d > maxReachGap) { maxReachGap = d; gapAt = `${r.target.point}@${t.toFixed(2)}s`; }
      }
    }
    const rOk = maxReachGap <= 0.08 && minAnkle >= 0.95;
    if (!rOk) bad++;
    console.log(`  actor ${id.padEnd(3)} reach=${(maxReachGap * 100).toFixed(1)} cm (${gapAt || "n/a"}) · ankleY=[${minAnkle.toFixed(2)}..${maxAnkle.toFixed(2)}] ${rOk ? "ok" : "FAIL_ACTOR"}`);
  }

  console.log(`[H3 RAIL PROBE] ${bad ? bad + " problem(s)" : "clean"}`);
  if (bad) process.exitCode = 1;
}
