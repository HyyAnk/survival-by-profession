// Writes & probes the H3 Aircraft / Helicopter Engine test stage `episodes/_h3_heli_test/`:
//   - `h1` (`utility` helicopter): parked on rooftop pad (y=2.6 m) -> passenger boards via skid -> rotor spool-up & blur disc ->
//     3D banked flight & airspeed pitch -> flare & skid landing on ground pad (y=0) -> spool-down + downwash dust puffs
//   - `h2` (`transport` rescue helicopter): hovering at y=6.5 m with searchlight + 3D rope ladder (`ropeLadder`) + rescue winch (`winch`)
//     carrying survivor `res` (`heli_winch_hang`) while `jmp` jumps onto rooftop (`how: "jump"`)
//   node pipeline/h3/motion-heli.mjs [--probe]
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, ensureDir } from "../lib/common.mjs";

const ENGINE = path.join(ROOT, "channel", "h3", "engine");
const imp = (f) => import(pathToFileURL(path.join(ENGINE, f)).href);
const KIT = pathToFileURL(path.join(ROOT, "channel", "atlas", "kit")).href + "/";

const OUT = path.join(ROOT, "episodes", "_h3_heli_test");
const DURATION = 20.0;
const RIG = "d";

const cast = {
  rig: RIG,
  actors: {
    plt: { height: 1, expr: "focused", jacket: "#283a4a", trousers: "#1a1f24", shoes: "#222222", cap: "#1c2838" },
    pas: { height: 1, expr: "focused", hoodie: "#8a3f2f", trousers: "#20242c", shoes: "#3b2f27", beanie: "#c97a28" },
    res: { height: 1.01, expr: "grim", jacket: "#b55228", trousers: "#1e232a", shoes: "#2c241e", helmet: "#e2b838" },
    jmp: { height: 0.99, expr: "focused", coat: "#3d5142", trousers: "#20242c", shoes: "#2e2722", hair: "crop", hairColor: "#2c221e" },
  },
};

const h1 = {
  id: "h1",
  model: { id: "helicopter", variant: "utility", seed: 1 },
  curve: true,
  round: 6,
  ease: "smooth",
  rotor: [[0, 0.2], [1.2, 0.25], [3.6, 1.0], [16.4, 1.0], [19.4, 0.0]],
  path: [
    { t: 0, pos: [-14, 0, -10] },
    { t: 4.5, pos: [-14, 0, -10], stop: true },
    { t: 7.2, pos: [-14, 8.6, -4] },
    { t: 10.6, pos: [2, 10.0, 6] },
    { t: 13.8, pos: [14, 6.2, 2] },
    { t: 16.5, pos: [14, 0, -2], stop: true },
    { t: 20.0, pos: [14, 0, -2] },
  ],
};

const h2 = {
  id: "h2",
  model: { id: "helicopter", variant: "transport", seed: 6 },
  curve: true,
  round: 5,
  doorsOpen: "door_r",
  searchlight: true,
  rotor: 1.0,
  ropeLadder: { side: "l", length: 4.4, deployAt: 2.0 },
  joints: {
    winch: [[0, 0.4], [5.0, 3.8, "smooth"], [12.0, 3.8], [16.5, 0.6, "smooth"]],
  },
  path: [
    { t: 0, pos: [-2, 6.6, 16] },
    { t: 10.0, pos: [-2, 6.8, 16] },
    { t: 20.0, pos: [6, 7.2, 18] },
  ],
};

const world = {
  name: "H3 Helicopter Engine Showcase",
  background: "#b8ccd8",
  fog: { color: "#b8ccd8", near: 65, far: 210 },
  look: {
    mode: "cine",
    tone: "aces",
    exposure: 1.7,
    env: 0.4,
    ao: { radius: 0.35, intensity: 0.85 },
    bloom: { strength: 0.2, radius: 0.45, threshold: 1.2 },
    dof: null,
    vignette: 0.24,
  },
  lights: [
    { type: "hemisphere", sky: "#cfe2ef", ground: "#3c4248", intensity: 1.1 },
    {
      id: "sun",
      type: "directional",
      color: "#fff0d8",
      intensity: 2.25,
      pos: [35, 32, -25],
      target: [0, 2, 4],
      castShadow: true,
      shadowSize: 2048,
      shadowRadius: 2.5,
      bounds: [-45, 45, 45, -45],
      far: 140,
    },
  ],
  prefabs: [
    { type: "floor_plane", pos: [0, 0, 4], size: [180, 180], color: "#586068" },
    // Ground helipad marking slab for h1 takeoff
    { id: "helipad_pad", type: "wall_box", pos: [-14, 0.015, -10], size: [12, 0.03, 12], color: "#68707a", cast: false },
    // Ground landing pad at destination
    { id: "dest_pad", type: "wall_box", pos: [14, 0.015, -2], size: [12, 0.03, 12], color: "#68707a", cast: false },
  ],
};

await imp("clips/index.js");
const { prepareVehicles } = await imp("vehicle-geo.js");
const V = await imp("motion-vehicle.js");
const A = await imp("motion-aircraft.js");
const preScene = { vehicles: [JSON.parse(JSON.stringify(h1)), JSON.parse(JSON.stringify(h2))] };
await prepareVehicles(preScene, KIT);
A.attachAircraftEnv(preScene, world);
const pasWait = V.vehiclePoint(preScene.vehicles[0], "board_r", 0.8);

const actors = {
  plt: {
    motion: {
      start: { pos: [-14, -10], y: 0, yaw: 0 },
      segs: [{ t0: 0, clip: "heli_sit_pilot" }],
      ride: [{ t0: 0, t1: DURATION + 10, vehicle: "h1", seat: "seat_driver", point: "pelvis", offset: [0, 0.03, -0.05] }],
    },
  },
  pas: {
    motion: {
      start: { pos: [pasWait.x + 1.8, pasWait.z - 1.2], y: 0, yaw: -0.7 },
      segs: [
        { t0: 0, clip: "idle_alert" },
        { t0: 0.2, clip: "walk", to: [pasWait.x, pasWait.z], arrive: 1.0, fade: 0.2 },
      ],
      board: [{ t: 1.1, vehicle: "h1", door: "r", seat: "seat_cabin" }],
      alight: [{ t: 16.9, door: "r" }],
    },
  },
  res: {
    motion: {
      start: { pos: [-2, 16], y: 3.0, yaw: 0 },
      segs: [{ t0: 0, clip: "heli_winch_hang" }],
      board: [{ t: 0, vehicle: "h2", seat: "winch", how: "winch" }],
    },
  },
  jmp: {
    motion: {
      start: { pos: [-2, 16], y: 7.3, yaw: 0 },
      segs: [{ t0: 0, clip: "heli_sit_cabin" }],
      ride: [{ t0: 0, t1: 11.5, vehicle: "h2", seat: "seat_cabin", point: "pelvis", offset: [0, 0.03, -0.05] }],
      alight: [{ t: 11.2, vehicle: "h2", door: "r", how: "jump", toY: 0 }],
    },
  },
};

const scene = {
  title: "H3 Helicopter Engine Test",
  duration: DURATION,
  capsuleRadius: 0.2,
  audio: {},
  vehicles: [h1, h2],
  camera: {
    fov: 44,
    shots: [
      // 1) Rooftop boarding + rotor spool-up & blur disc (elevated angle clear of helipad parapet)
      { t0: 0, t1: 5.5, fov: 44, pos0: [-4.5, 6.2, -16], pos1: [-3.5, 6.8, -17], look0: [-13.5, 3.8, -10], look1: [-14, 4.4, -9.5], ease: "smoothstep" },
      // 2) Liftoff & banked 3D turn + downwash dust
      { t0: 5.5, t1: 13.5, fov: 48, pos0: [8, 12.5, -14], pos1: [12, 11.5, 2], look0: [-5, 7.2, 2], look1: [0, 5.2, 14], ease: "smoothstep" },
      // 3) Transport heli rescue winch + jump + h1 touchdown & spool down
      { t0: 13.5, t1: DURATION, fov: 46, pos0: [22, 8.2, 10], pos1: [24, 5.8, -6], look0: [2, 4.2, 14], look1: [14, 1.4, -2], ease: "smoothstep" },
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
console.log(`[H3 HELI] wrote ${OUT} (${DURATION}s, ${Object.keys(actors).length} actors, 2 helicopters)`);

if (process.argv.includes("--probe")) {
  const { compileSceneTracks, evalTrack, worldJoints } = await imp("motion-track.js");
  const { dimsForRig } = await imp("motion-ik.js");

  const sc = JSON.parse(fs.readFileSync(path.join(OUT, "scene.json"), "utf8"));
  await prepareVehicles(sc, KIT);
  A.attachAircraftEnv(sc, world);
  const VS = new Map(sc.vehicles.map((v) => [v.id, v]));
  const tracks = compileSceneTracks(sc, Object.entries(cast.actors), (id, cfg) => dimsForRig(RIG, cfg), null, world);

  let bad = 0;
  // 1) Rotor RPM curve, integrated angle monotonicity, 3D banking & pitch
  const vh1 = VS.get("h1"), vh2 = VS.get("h2");
  let prevAng = -1, monoOk = true, maxAlt = 0, maxBank = 0, maxPitch = 0;
  for (let f = 0; f <= DURATION * 15; f++) {
    const t = f / 15;
    const F = V.vehicleFrame(vh1, t);
    const ang = V.jointAt(vh1, "rotor_main", t, F.at);
    if (ang < prevAng - 1e-4) monoOk = false;
    prevAng = ang;
    maxAlt = Math.max(maxAlt, F.pos.y);
    maxBank = Math.max(maxBank, Math.abs(F.at.roll));
    maxPitch = Math.max(maxPitch, Math.abs(F.at.pitch));
  }
  const airOk = monoOk && maxAlt > 9.5 && maxBank > 0.04 && maxPitch > 0.02;
  if (!airOk) bad++;
  console.log(`  h1 rotorMono=${monoOk} · maxAlt=${maxAlt.toFixed(2)}m · bank=${(maxBank * 180 / Math.PI).toFixed(1)}deg · pitch=${(maxPitch * 180 / Math.PI).toFixed(1)}deg ${airOk ? "ok" : "FAIL_FLIGHT"}`);

  // 2) Downwash FX & rope ladder check
  const wash = A.aircraftDownwashFx(sc.vehicles, DURATION);
  const lad = V.ropeLadderAt(vh2, V.ropeLadderCfg(vh2), 8.0);
  const fxOk = wash.puffs.length >= 60 && lad && lad.len > 4.0;
  if (!fxOk) bad++;
  console.log(`  downwash puffs=${wash.puffs.length} · h2 ropeLadder=${lad?.len.toFixed(2)}m ${fxOk ? "ok" : "FAIL_FX"}`);

  // 3) Actor reach & winch / jump elevation sanity
  for (const id of ["plt", "pas", "res", "jmp"]) {
    const tr = tracks.get(id);
    let minAnkle = Infinity, maxAnkle = -Infinity, maxGap = 0, gapAt = "";
    const reaches = (tr.reach || []).filter((r) => r.target?.vehicle);
    for (let f = 0; f <= DURATION * 30; f++) {
      const t = f / 30;
      const J = worldJoints(tr, evalTrack(tr, t));
      if (!Number.isFinite(J.pelvisP.y)) { bad++; break; }
      minAnkle = Math.min(minAnkle, J.anLP.y, J.anRP.y);
      maxAnkle = Math.max(maxAnkle, J.anLP.y, J.anRP.y);
      for (const r of reaches) {
        if (t < r.t0 + r.fade || t > r.t1 - (r.fadeOut || 0)) continue;
        const want = V.vehiclePoint(VS.get(r.target.vehicle), r.target.point, t);
        const got = J[r.limb === "handL" ? "haLP" : "haRP"];
        const d = want.distanceTo(got);
        if (d > maxGap) { maxGap = d; gapAt = `${r.target.point}@${t.toFixed(2)}s`; }
      }
    }
    const aOk = maxGap <= 0.12 && Number.isFinite(minAnkle);
    if (!aOk) bad++;
    console.log(`  actor ${id.padEnd(3)} reach=${(maxGap * 100).toFixed(1)}cm (${gapAt || "n/a"}) · ankleY=[${minAnkle.toFixed(2)}..${maxAnkle.toFixed(2)}] ${aOk ? "ok" : "FAIL_ACTOR"}`);
  }

  console.log(`[H3 HELI PROBE] ${bad ? bad + " problem(s)" : "clean"}`);
  if (bad) process.exitCode = 1;
}
