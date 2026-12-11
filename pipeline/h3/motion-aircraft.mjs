// Writes the H3 wave-6f test stage `episodes/_h3_aircraft_test/`: helicopter flight (3D path + accel/cruise pitch-down,
// flare pitch-up, turn bank roll), spinning main/tail rotors + blur disc, radial rotor downwash on dust particles &
// instanced `grass_patch`, hanging 3D rope ladder climb UP into a hovering cabin & climb DOWN onto a rooftop, and
// jumping out onto a rooftop with ballistic drop + roll.
//   node pipeline/h3/motion-aircraft.mjs [--probe]   then  node pipeline/h3/motion-check.mjs episodes/_h3_aircraft_test
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, ensureDir } from "../lib/common.mjs";

const ENGINE = path.join(ROOT, "channel", "h3", "engine");
const imp = (f) => import(pathToFileURL(path.join(ENGINE, f)).href);
const KIT = pathToFileURL(path.join(ROOT, "channel", "atlas", "kit")).href + "/";

const OUT = path.join(ROOT, "episodes", "_h3_aircraft_test");
const DURATION = 26.0;
const RIG = "d";

const cast = {
  rig: RIG,
  actors: {
    pilot: { height: 1.0, expr: "focused", jacket: "#2c3d4f", trousers: "#1f242c", shoes: "#1e1a18", cap: "#1a2028" },
    climber: { height: 1.0, expr: "focused", hoodie: "#7d4b2a", trousers: "#232730", shoes: "#2b221c", hair: "crop", hairColor: "#1d1815" },
    jumper: { height: 1.0, expr: "grim", coat: "#3b4f3a", trousers: "#1c2026", shoes: "#27211b", cap: "#252b25" },
  },
};

const heli = {
  id: "heli",
  model: { id: "helicopter", variant: "utility", seed: 1 },
  curve: true,
  ease: "smooth",
  rotor: [[0, 0.25], [1.1, 1.0], [23.6, 1.0], [25.6, 0.15]],
  ropeLadder: {
    side: "r",
    length: 4.5,
    sway: 1.0,
    deploy: [[0, 0], [1.8, 0], [2.7, 1], [9.6, 1], [10.4, 0], [16.0, 0], [16.8, 1], [22.2, 1], [23.0, 0]],
  },
  path: [
    // Settled on pad, lift off to hover for rope-ladder pickup (facing +Z departure corridor)
    { t: 0.0, pos: [0, 0, 0], yaw: 0, stop: true },
    { t: 1.2, pos: [0, 0, 0], yaw: 0, stop: true },
    { t: 2.8, pos: [0, 3.8, 0], yaw: 0, stop: true },
    { t: 9.8, pos: [0, 3.8, 0], yaw: 0, stop: true },
    // Fast curved flight: nose-down forward accel along +Z, sweep right bank & climb, then flare nose-UP over rooftop
    { t: 11.4, pos: [0.6, 8.2, 6.2], v: 6.5 },
    { t: 13.6, pos: [11.5, 14.2, 6.8], v: 8.5 },
    { t: 15.6, pos: [18.8, 7.6, 0.9], v: 3.5 },
    { t: 16.5, pos: [20.0, 5.4, 0.0], yaw: 0, stop: true },
    // Hover 2.2 m above 3.2 m rooftop while jumper leaps out & climber descends rope ladder
    { t: 22.0, pos: [20.0, 5.4, 0.0], yaw: 0, stop: true },
    // Depart smoothly & touch down cleanly on far ground pad
    { t: 23.8, pos: [28.0, 2.8, -6.0], v: 4.5 },
    { t: 25.0, pos: [34.0, 0.0, -9.0], yaw: -0.35, stop: true },
  ],
};

const vehicles = [heli];
const scene0 = { vehicles };
const { prepareVehicles } = await imp("vehicle-geo.js");
await prepareVehicles(scene0, KIT);

const world = {
  id: "aircraft_test",
  sky: { preset: "overcast", wind: [0.45, 0.12] },
  prefabs: [
    { id: "ground", type: "floor_plane", pos: [15, 0, 0], size: [90, 60], tex: "floorConcrete", repeat: [24, 16], color: "#5e656f" },
    // Instanced grass around the helipad so rotor downwash visibly whips blades outward
    { id: "pad_grass", type: "grass_patch", pos: [0, 0, 0], size: [18, 18], count: 950, height: 0.44, wind: [0.45, 0.12] },
    // 2-story concrete building with rooftop deck at y = 3.2 m
    { id: "roof_bldg", type: "wall_box", pos: [20, 1.6, 0], size: [12, 3.2, 12], color: "#68707a" },
    { id: "roof_hvac", type: "wall_box", pos: [24.2, 3.65, -3.5], size: [1.8, 0.9, 1.4], color: "#8c939c" },
    { id: "roof_curb_n", type: "wall_box", pos: [20, 3.35, -5.8], size: [12, 0.3, 0.3], color: "#505760" },
    { id: "roof_curb_s", type: "wall_box", pos: [20, 3.35, 5.8], size: [12, 0.3, 0.3], color: "#505760" },
  ],
};

const actors = {
  pilot: {
    motion: {
      ride: [{ t0: 0, t1: DURATION, vehicle: "heli", seat: "seat_driver", fade: 0, fadeOut: 0 }],
      segs: [{ t0: 0, clip: "heli_sit_pilot" }],
    },
  },
  climber: {
    motion: {
      start: { pos: [3.2, 0, 0.5], yaw: -Math.PI / 2 },
      segs: [
        { t0: 0, clip: "idle_alert" },
        { t0: 2.6, clip: "run", to: [2.1, 0.1], arrive: 3.4, fade: 0.2 },
        { t0: 22.3, clip: "walk", to: [22.8, 1.4], arrive: 24.0, y: 3.2, fade: 0.25 },
      ],
      board: [{ t: 3.5, vehicle: "heli", how: "rope_ladder", side: "r", seat: "seat_cabin_r" }],
      alight: [{ t: 17.6, vehicle: "heli", how: "rope_ladder", side: "r", toY: 3.2 }],
    },
  },
  jumper: {
    motion: {
      ride: [{ t0: 0, t1: 17.2, vehicle: "heli", seat: "seat_cabin_l", fade: 0, fadeOut: 0 }],
      segs: [
        { t0: 0, clip: "heli_sit_cabin" },
        { t0: 19.6, clip: "run", to: [16.5, 2.2], arrive: 21.2, y: 3.2, fade: 0.25 },
      ],
      alight: [{ t: 17.0, vehicle: "heli", how: "jump", side: "l", toY: 3.2, roll: true }],
    },
  },
};

const cam = (t0, t1, pos0, look0, pos1 = pos0, look1 = look0, fov = 46) => ({ t0, t1, fov, pos0, pos1, look0, look1, ease: "smoothstep" });
const scene = {
  title: "H3 Wave 6f Aircraft / Helicopter Engine test",
  duration: DURATION,
  capsuleRadius: 0.2,
  audio: {},
  fxWind: [0.45, 0.12],
  camera: {
    fov: 46,
    shots: [
      // Shot 1: Takeoff hover & downwash blowing dust + grass patch
      cam(0.0, 3.8, [-6.5, 2.2, 9.2], [0.2, 1.6, 0.0], [-5.5, 2.8, 8.8], [0.5, 2.2, 0.0], 48),
      // Shot 2: Rope ladder climb UP into hovering cabin
      cam(3.8, 10.2, [6.2, 2.4, 7.6], [1.4, 2.8, 0.2], [5.8, 3.2, 7.2], [1.2, 3.3, 0.2], 46),
      // Shot 3: Low oblique tracking curved flight, pitch-down cruise, bank roll & braking flare over rooftop
      cam(10.2, 16.5, [10.0, 11.4, 27.0], [10.0, 10.2, 2.5], [14.0, 9.5, 17.5], [18.5, 6.2, 0.5], 50),
      // Shot 4: Rooftop jump + roll AND rope ladder climb DOWN onto rooftop + heli departure
      cam(16.5, DURATION, [12.5, 9.2, 11.5], [19.8, 4.2, 0.0], [14.5, 8.8, 11.8], [20.5, 4.0, -0.5], 48),
    ],
  },
  actors,
  vehicles,
  fx: [],
  overlays: {
    situationBars: [
      { t0: 0.2, t1: 3.6, location: "HELIPAD", label: "LIFTOFF & ROTOR DOWNWASH" },
      { t0: 4.0, t1: 9.8, location: "HOVER PICKUP", label: "ROPE LADDER CLIMB UP" },
      { t0: 10.4, t1: 16.2, location: "CITY APPROACH", label: "PITCH / BANK / FLARE" },
      { t0: 16.8, t1: 25.0, location: "ROOFTOP", label: "JUMP + ROPE LADDER DOWN" },
    ],
  },
};

ensureDir(OUT);
const write = (name, data) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(data, null, 2) + "\n", "utf8");
write("world.json", world);
write("cast.json", cast);
write("scene.json", scene);
console.log(`[H3 AIRCRAFT TEST] wrote ${OUT} (${DURATION}s, ${vehicles.length} heli, ${Object.keys(actors).length} actors)`);

// ---------------------------------------------------------------------------------------------------------------------
// --probe: deterministic verification of rotor spin, accel/brake pitch & turn roll, downwash, ladder climb & roof drop
// ---------------------------------------------------------------------------------------------------------------------
if (process.argv.includes("--probe")) {
  await imp("clips/index.js");
  const V = await imp("motion-vehicle.js");
  const { attachAircraftEnv, aircraftDownwashFx } = await imp("motion-aircraft.js");
  const { compileSceneTracks, evalTrack, worldJoints } = await imp("motion-track.js");
  const { dimsForRig } = await imp("motion-ik.js");
  const { analyzeH3Foley } = await import(pathToFileURL(path.join(ROOT, "pipeline", "h3", "fx-foley.mjs")).href);

  attachAircraftEnv(scene, world);
  const castEntries = Object.entries(cast.actors).map(([id, cfg]) => ({ id, cfg }));
  const tracks = compileSceneTracks(scene, castEntries, (id, cfg) => dimsForRig(RIG, cfg), null, world);
  const H0 = scene.vehicles[0];
  const cfgLad = V.ropeLadderCfg(H0);

  let bad = 0;
  const fail = (msg) => { bad++; console.error(`  [FAIL] ${msg}`); };
  const ok = (msg) => console.log(`  [OK]   ${msg}`);

  // 1. Rotor spin monotonicity & tail multiplier
  const r1 = V.jointAt(H0, "rotor_main", 1.0);
  const r2 = V.jointAt(H0, "rotor_main", 5.0);
  const r3 = V.jointAt(H0, "rotor_main", 15.0);
  const rt1 = V.jointAt(H0, "rotor_tail", 1.0);
  const rt2 = V.jointAt(H0, "rotor_tail", 5.0);
  if (!(r2 > r1 + 3000 && r3 > r2 + 8000)) fail(`rotor_main spin not monotonically advancing (${r1.toFixed(0)} -> ${r2.toFixed(0)} -> ${r3.toFixed(0)})`);
  else ok(`rotor_main spin: 1s=${r1.toFixed(0)}° -> 5s=${r2.toFixed(0)}° -> 15s=${r3.toFixed(0)}°`);
  if (!((rt2 - rt1) > 3.5 * (r2 - r1))) fail(`rotor_tail ratio too low`);
  else ok(`rotor_tail spin ratio: ${((rt2 - rt1) / (r2 - r1)).toFixed(2)}x main`);

  // 2. Acceleration pitch-down, turn bank roll, flare pitch-up, ground settle
  let maxCruisePitch = -Infinity, minBrakePitch = Infinity, maxBankRoll = 0;
  for (let t = 10.2; t <= 16.4; t += 0.05) {
    const f = V.vehicleAt(H0, t);
    if (f.pitch > maxCruisePitch) maxCruisePitch = f.pitch;
    if (f.pitch < minBrakePitch) minBrakePitch = f.pitch;
    if (Math.abs(f.roll) > maxBankRoll) maxBankRoll = Math.abs(f.roll);
  }
  const ground0 = V.vehicleAt(H0, 0.2);
  const groundEnd = V.vehicleAt(H0, 25.5);
  if (!(maxCruisePitch > 0.04)) fail(`accel/cruise nose-down pitch too small (${maxCruisePitch.toFixed(3)} rad)`);
  else ok(`accel/cruise nose-down pitch = +${(maxCruisePitch * 180 / Math.PI).toFixed(1)}°`);
  if (!(minBrakePitch < -0.015)) fail(`decel/flare nose-up pitch too small (${minBrakePitch.toFixed(3)} rad)`);
  else ok(`decel/flare nose-up pitch = ${(minBrakePitch * 180 / Math.PI).toFixed(1)}°`);
  if (!(maxBankRoll > 0.03)) fail(`turn bank roll too small (${maxBankRoll.toFixed(3)} rad)`);
  else ok(`turn bank roll = ${(maxBankRoll * 180 / Math.PI).toFixed(1)}°`);
  if (Math.abs(ground0.pitch) > 0.01 || Math.abs(groundEnd.pitch) > 0.02 || Math.abs(groundEnd.roll) > 0.02) {
    fail(`landed attitude not level (start=${ground0.pitch.toFixed(3)}, end=${groundEnd.pitch.toFixed(3)}/${groundEnd.roll.toFixed(3)})`);
  } else ok(`ground pitch/roll settled: start=${ground0.pitch.toFixed(4)} end=${groundEnd.pitch.toFixed(4)}`);

  // 3. Downwash ground detection & rooftop AGL
  const dwPad = V.aircraftDownwashAt(vehicles, 3.0)[0];
  const dwCruise = V.aircraftDownwashAt(vehicles, 13.6);
  const dwRoof = V.aircraftDownwashAt(vehicles, 18.5)[0];
  if (!dwPad || dwPad.strength < 0.35 || Math.abs(dwPad.groundY - 0) > 0.1) fail(`pad downwash missing or weak (${JSON.stringify(dwPad)})`);
  else ok(`pad downwash active at 3s: hAGL=${dwPad.hAGL.toFixed(2)} m strength=${dwPad.strength.toFixed(2)}`);
  if (dwCruise.length > 0 && dwCruise[0].strength > 0.25) fail(`cruise altitude too low for downwash falloff (${dwCruise[0].strength})`);
  else ok(`high-altitude cruise downwash falloff ok`);
  if (!dwRoof || Math.abs(dwRoof.groundY - 3.2) > 0.1 || dwRoof.strength < 0.5) fail(`rooftop downwash failed to detect 3.2m roof (${JSON.stringify(dwRoof)})`);
  else ok(`rooftop downwash hits y=${dwRoof.groundY.toFixed(2)} m (hAGL=${dwRoof.hAGL.toFixed(2)} m, strength=${dwRoof.strength.toFixed(2)})`);

  const dwFx = aircraftDownwashFx(vehicles, DURATION, scene.fxWind);
  if (dwFx.puffs.length < 100 || dwFx.timeline.length < 5) fail(`aircraftDownwashFx empty (${dwFx.puffs.length} puffs, ${dwFx.timeline.length} timeline)`);
  else ok(`aircraftDownwashFx generated ${dwFx.puffs.length} dust puffs, ${dwFx.timeline.length} timeline beats`);

  // 4. Rope ladder deploy / retract / redeploy
  const ldUp = V.ropeLadderAt(H0, cfgLad, 5.5);
  const ldHide = V.ropeLadderAt(H0, cfgLad, 13.0);
  const ldRoof = V.ropeLadderAt(H0, cfgLad, 18.5);
  if (!(ldUp.deploy > 0.9 && ldHide.deploy < 0.05 && ldRoof.deploy > 0.9)) {
    fail(`rope ladder deploy states unexpected (${ldUp.deploy.toFixed(2)}, ${ldHide.deploy.toFixed(2)}, ${ldRoof.deploy.toFixed(2)})`);
  } else ok(`rope ladder deploy/retract/redeploy ok (${ldUp.deploy.toFixed(2)} -> ${ldHide.deploy.toFixed(2)} -> ${ldRoof.deploy.toFixed(2)})`);

  // 5. Actor rooftop landings (`climber` via rope ladder down, `jumper` via jump + roll) & pose validity
  for (const id of ["pilot", "climber", "jumper"]) {
    const tr = tracks.get(id);
    let hasNaN = false;
    let maxRootJump = 0;
    let prevPos = null;
    for (let t = 0; t <= DURATION; t += 1 / 30) {
      const ev = evalTrack(tr, t);
      const J = worldJoints(tr, ev);
      const p = J.pelvisP;
      if ([p.x, p.y, p.z, J.headP.x, J.headP.y].some((v) => !Number.isFinite(v))) { hasNaN = true; break; }
      if (prevPos) {
        const d = Math.hypot(p.x - prevPos.x, p.y - prevPos.y, p.z - prevPos.z);
        if (d > maxRootJump) maxRootJump = d;
      }
      prevPos = { x: p.x, y: p.y, z: p.z };
    }
    if (hasNaN) fail(`${id} produced NaN coordinates`);
    if (maxRootJump > 0.55) fail(`${id} large single-frame root jump (${(maxRootJump * 100).toFixed(1)} cm)`);
    else ok(`${id} continuous motion (max step ${(maxRootJump * 100).toFixed(1)} cm/f)`);
  }

  // Rooftop landing height check for climber & jumper at end of sequence (t = 24.5s)
  for (const id of ["climber", "jumper"]) {
    const tr = tracks.get(id);
    const ev = evalTrack(tr, 24.5);
    const J = worldJoints(tr, ev);
    const minFootY = Math.min(J.anLP.y, J.anRP.y) - tr.dims.ankleH;
    if (Math.abs(minFootY - 3.2) > 0.12) fail(`${id} rooftop foot y=${minFootY.toFixed(3)} m (expected 3.200 m)`);
    else ok(`${id} settled cleanly on rooftop y=${minFootY.toFixed(3)} m`);
  }

  // 6. Auto-foley helicopter cues
  const fol = await analyzeH3Foley({ epDir: OUT, scene, world, cast });
  const heliCues = fol.cues.filter((c) => /helicopter|heli-|rope-ladder/.test(c.name));
  if (heliCues.length < 3) fail(`expected >= 3 helicopter/rope-ladder foley cues, got ${heliCues.length}`);
  else ok(`fx-foley produced ${heliCues.length} aircraft cues (${[...new Set(heliCues.map((c) => c.name))].join(", ")})`);

  console.log(`[H3 AIRCRAFT PROBE] ${bad ? bad + " problem(s)" : "ALL CLEAN"}`);
  if (bad) process.exitCode = 1;
}
