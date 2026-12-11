// Writes the H3 fixed-wing aircraft test stage `episodes/_h3_fixed_wing_test/`:
//   - Airliner (narrowbody): mobile boarding stairs (`stairs` + `rollAway`), runway takeoff roll + `Vr` nose-up rotation,
//     climb + coordinated bank roll + auto landing gear & bay-door retract/extend, approach flare + touchdown tire smoke +
//     runway skid marks + derotation, inflatable emergency escape slide deployment & slide evacuation.
//   - Small twin-prop plane doing ground idle -> low runway flyby (prop spin + Z-axis blur discs).
// Usage:
//   node pipeline/h3/motion-fixed-wing.mjs --probe
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, ensureDir } from "../lib/common.mjs";

const ENGINE = path.join(ROOT, "channel", "h3", "engine");
const imp = (f) => import(pathToFileURL(path.join(ENGINE, f)).href);
const KIT = pathToFileURL(path.join(ROOT, "channel", "atlas", "kit")).href + "/";

const OUT = path.join(ROOT, "episodes", "_h3_fixed_wing_test");
const DURATION = 27.0;
const RIG = "d";

const cast = {
  rig: RIG,
  actors: {
    pilot: { height: 1.0, expr: "focused", jacket: "#1e2a3a", trousers: "#181d24", shoes: "#161618", cap: "#1c2533" },
    pax: { height: 1.0, expr: "focused", hoodie: "#3b6e8c", trousers: "#22262e", shoes: "#28221e", hair: "crop", hairColor: "#231c18" },
  },
};

const airliner = {
  id: "jet1",
  model: { id: "airliner", variant: "narrowbody", seed: 2 },
  curve: true,
  ease: "smooth",
  stairs: { door: "door_fl", rollAway: 6.2, rollDur: 1.4, rollDist: 4.5 },
  escapeSlide: { door: "door_rl", at: 22.0, dur: 1.4 },
  path: [
    // Parked on apron while passenger boards stairs (0 -> 7.6s)
    { t: 0.0, pos: [0, 0, -40], yaw: 0, stop: true },
    { t: 7.6, pos: [0, 0, -40], yaw: 0, stop: true },
    // Runway takeoff roll -> Vr rotation & liftoff around t=10.8s
    { t: 10.0, pos: [0, 0, -14], v: 11.0 },
    { t: 11.2, pos: [0, 0.25, 2], v: 15.0 },
    // Climb & coordinated right bank turn -> gear retracts in flight
    { t: 13.4, pos: [14, 11.0, 38], v: 18.0 },
    { t: 15.6, pos: [42, 16.0, 42], v: 18.0 },
    { t: 17.6, pos: [46, 8.5, 4], v: 15.0 },
    // Approach & flare -> main gear touchdown at t=19.4s
    { t: 19.4, pos: [46, 0.06, -24], v: 12.0 },
    { t: 21.8, pos: [46, 0, -52], yaw: Math.PI, stop: true },
    { t: DURATION, pos: [46, 0, -52], yaw: Math.PI, stop: true },
  ],
};

const propPlane = {
  id: "prop1",
  model: { id: "small_plane", variant: "twin_prop", seed: 5 },
  curve: true,
  ease: "smooth",
  path: [
    { t: 0.0, pos: [-26, 0, -32], yaw: 0, stop: true },
    { t: 7.0, pos: [-26, 0, -32], yaw: 0, stop: true },
    { t: 11.0, pos: [-26, 0, 8], v: 12.0 },
    { t: 15.0, pos: [-26, 9.0, 56], v: 16.0 },
    { t: 21.0, pos: [-26, 12.0, 120], v: 16.0 },
  ],
};

const vehicles = [airliner, propPlane];
const scene0 = { vehicles };
const { prepareVehicles } = await imp("vehicle-geo.js");
await prepareVehicles(scene0, KIT);

const world = {
  id: "fixed_wing_test",
  sky: { preset: "clear", wind: [0.4, 0.1] },
  prefabs: [
    { id: "runway", type: "floor_plane", pos: [12, 0, 10], size: [140, 220], tex: "floorConcrete", repeat: [24, 38], color: "#525861" },
  ],
};

const { stairsGeometry } = await imp("motion-aircraft.js");
const sg = stairsGeometry(airliner);
const footW0 = [sg ? sg.footL.x : -5.6, (sg ? sg.footL.z : 7.5) - 40];

const actors = {
  pilot: {
    motion: {
      start: { pos: [-0.46, -28.0], yaw: 0 },
      ride: [{ t0: 0, t1: DURATION, vehicle: "jet1", seat: "seat_driver" }],
      segs: [{ t0: 0, t1: DURATION, clip: "plane_sit_pilot" }],
    },
  },
  pax: {
    motion: {
      start: { pos: [footW0[0] - 1.5, footW0[1]], yaw: Math.PI * 0.5 },
      segs: [{ t0: 0, t1: 1.5, clip: "walk", to: [footW0[0], footW0[1]] }],
      board: [{ t: 1.5, vehicle: "jet1", seat: "seat_front", how: "stairs", door: "door_fl", then: "cabin_sit_passenger" }],
      alight: [{ t: 23.6, vehicle: "jet1", how: "slide", door: "door_rl", then: "idle_alert" }],
    },
  },
};

const cam = (t0, t1, pos0, look0, pos1 = pos0, look1 = look0, fov = 46) => ({
  t0, t1, follow: "pan", ease: "smooth", fov, pos0, look0, pos1, look1,
});

const scene = {
  id: "fixed_wing_test",
  duration: DURATION,
  audio: {},
  fxWind: [0.4, 0.1],
  camera: {
    fov: 48,
    shots: [
      // Shot 1: Mobile boarding stairs & passenger boarding forward left door + stairs rollaway
      cam(0.0, 6.6, [-14.5, 3.2, -22.5], [-2.5, 2.3, -32.0], [-12.5, 3.8, -21.0], [-1.8, 2.2, -33.0], 46),
      // Shot 2: Runway takeoff roll, nose-up Vr rotation, climb & landing gear retraction
      cam(6.6, 15.8, [-14.0, 4.2, 8.0], [0.0, 2.0, -6.0], [18.0, 14.0, 56.0], [22.0, 12.0, 34.0], 50),
      // Shot 3: Approach flare, main gear touchdown tire smoke, skid marks & derotation
      cam(15.8, 22.0, [26.0, 3.6, -42.0], [46.0, 1.8, -24.0], [28.0, 3.2, -56.0], [46.0, 1.6, -46.0], 48),
      // Shot 4: Emergency escape slide deploy & evacuation down chute at door_rl
      cam(22.0, DURATION, [62.0, 3.8, -62.0], [49.5, 1.8, -42.0], [60.0, 3.2, -58.0], [50.2, 1.5, -42.0], 46),
    ],
  },
  actors,
  vehicles,
  fx: [],
  overlays: {
    situationBars: [
      { t0: 0.2, t1: 6.2, location: "APRONS", label: "BOARDING STAIRS & ROLLAWAY" },
      { t0: 6.8, t1: 15.4, location: "RUNWAY 09", label: "TAKEOFF ROTATION & GEAR UP" },
      { t0: 16.0, t1: 21.8, location: "RUNWAY 27", label: "FLARE & TIRE SMOKE TOUCHDOWN" },
      { t0: 22.2, t1: 26.8, location: "TAXIWAY", label: "ESCAPE SLIDE EVACUATION" },
    ],
  },
};

ensureDir(OUT);
const write = (name, data) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(data, null, 2) + "\n", "utf8");
write("world.json", world);
write("cast.json", cast);
write("scene.json", scene);
console.log(`[H3 FIXED-WING TEST] wrote ${OUT} (${DURATION}s, ${vehicles.length} planes, ${Object.keys(actors).length} actors)`);

// ---------------------------------------------------------------------------------------------------------------------
// --probe: deterministic checks on takeoff/landing attitude, gear retract, airborne wheel stop, smoke, stairs & slide
// ---------------------------------------------------------------------------------------------------------------------
if (process.argv.includes("--probe")) {
  await imp("clips/index.js");
  const V = await imp("motion-vehicle.js");
  const { attachAircraftEnv, aircraftTouchdownFx, escapeSlideGeometry } = await imp("motion-aircraft.js");
  const { compileSceneTracks, rootAt } = await imp("motion-track.js");
  const { dimsForRig } = await imp("motion-ik.js");
  const { analyzeH3Foley } = await import(pathToFileURL(path.join(ROOT, "pipeline", "h3", "fx-foley.mjs")).href);

  attachAircraftEnv(scene, world);
  const castEntries = Object.entries(cast.actors).map(([id, cfg]) => ({ id, cfg }));
  const tracks = compileSceneTracks(scene, castEntries, (id, cfg) => dimsForRig(RIG, cfg), null, world);
  const J = scene.vehicles[0];
  const P = scene.vehicles[1];

  let bad = 0;
  const fail = (msg) => { bad++; console.error(`  [FAIL] ${msg}`); };
  const ok = (msg) => console.log(`  [OK]   ${msg}`);

  // 1. Flight events & Vr / flare nose-up (-pitch) + coordinated turn bank
  const fev = V.fixedWingEvents(J);
  if (!fev.takeoffs.length || !fev.landings.length) fail(`expected takeoff + landing events, got ${fev.takeoffs.length}/${fev.landings.length}`);
  else ok(`flight events: takeoff@${fev.takeoffs[0].tLift.toFixed(2)}s -> landing@${fev.landings[0].tTouch.toFixed(2)}s`);

  let minTakeoffPitch = Infinity, maxAirRoll = 0;
  for (let t = 9.0; t <= 16.0; t += 0.05) {
    const f = V.vehicleAt(J, t);
    if (f.pitch < minTakeoffPitch) minTakeoffPitch = f.pitch;
    maxAirRoll = Math.max(maxAirRoll, Math.abs(f.roll));
  }
  const minPitchDeg = (minTakeoffPitch * 180) / Math.PI;
  const maxBankDeg = (maxAirRoll * 180) / Math.PI;
  if (minPitchDeg > -3.5) fail(`fixed-wing takeoff/climb pitch not nose-up (${minPitchDeg.toFixed(1)}°)`);
  else ok(`takeoff/climb nose-up pitch = ${minPitchDeg.toFixed(1)}°, turn bank = ${maxBankDeg.toFixed(1)}°`);

  // 2. Landing gear & bay door auto-retract / extend
  const gGnd = V.jointAt(J, "gear_l", 3.0);
  const gUp = V.jointAt(J, "gear_l", 14.8);
  const gdUp = V.jointAt(J, "gear_door_ll", 14.8);
  const gDownTouch = V.jointAt(J, "gear_l", fev.landings[0]?.tTouch ?? 19.3);
  if (!(gGnd < 2.0 && gUp > 75.0 && gdUp > 70.0 && gDownTouch < 5.0)) {
    fail(`gear cycle mismatch: gnd=${gGnd.toFixed(1)}° up=${gUp.toFixed(1)}° door=${gdUp.toFixed(1)}° touch=${gDownTouch.toFixed(1)}°`);
  } else {
    ok(`gear retract cycle: gnd=${gGnd.toFixed(1)}° -> air=${gUp.toFixed(1)}° (door ${gdUp.toFixed(1)}°) -> touch=${gDownTouch.toFixed(1)}°`);
  }

  // 3. Airborne wheels stop spinning in cruise while fan/prop keeps spinning
  const wA = V.jointAt(J, "wheel_l", 14.5), wB = V.jointAt(J, "wheel_l", 15.5);
  const fA = V.jointAt(J, "fan_l", 14.5), fB = V.jointAt(J, "fan_l", 15.5);
  const pA = V.jointAt(P, "prop_l", 12.0), pB = V.jointAt(P, "prop_l", 14.0);
  if (Math.abs(wB - wA) > 40) fail(`wheels still spinning rapidly at high altitude (${(wB - wA).toFixed(1)}°/s)`);
  else ok(`wheels ceased cruise spin (${(wB - wA).toFixed(1)}°/s) · jet fan spin=${(fB - fA).toFixed(0)}°/s · prop spin=${((pB - pA) * 0.5).toFixed(0)}°/s`);

  // 4. Touchdown tire smoke FX
  const tfx = aircraftTouchdownFx(scene.vehicles, DURATION, scene.fxWind);
  if (tfx.puffs.length < 20 || !tfx.timeline.length) fail(`touchdown smoke missing (puffs=${tfx.puffs.length})`);
  else ok(`touchdown FX generated ${tfx.puffs.length} tire smoke puffs, ${tfx.timeline.length} timeline beats`);

  // 5. Stairs & escape slide geometry + passenger slide evacuation landing
  const slg = escapeSlideGeometry(J);
  if (!sg || !slg) fail(`stairs/escapeSlide geometry missing`);
  else ok(`stairs ySill=${sg.ySill.toFixed(2)}m · slide run=${slg.run.toFixed(2)}m`);

  const paxTr = tracks.get("pax");
  const paxEnd = rootAt(paxTr, DURATION - 0.1);
  if (Math.abs(paxEnd.y) > 0.25) fail(`pax did not settle on runway after slide (y=${paxEnd.y.toFixed(3)})`);
  else ok(`pax completed stair board + slide evac cleanly (final y=${paxEnd.y.toFixed(3)} m)`);

  // 6. Auto-foley cues
  const foley = await analyzeH3Foley({ epDir: OUT, scene, world, cast });
  const planeCues = foley.cues.filter((c) => /jet-|small-plane-|slide-|fol-jet-/.test(c.name));
  if (planeCues.length < 4) fail(`too few fixed-wing foley cues (${planeCues.length})`);
  else ok(`fx-foley produced ${planeCues.length} fixed-wing cues (${[...new Set(planeCues.map((c) => c.name))].slice(0, 6).join(", ")})`);

  if (bad > 0) process.exit(1);
  console.log("[H3 FIXED-WING PROBE] ALL CLEAN");
}
