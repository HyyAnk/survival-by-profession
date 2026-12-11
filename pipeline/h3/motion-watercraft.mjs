// Writes & probes the H3 Watercraft Engine test stage `episodes/_h3_watercraft_test/`:
//   - undulating toon `water` (SEA_STATES "swell") synced with waterWaveAt() buoyancy
//   - low wooden `pier` (0.35 m) & tall concrete `quay` (1.8 m) with catenary mooring lines to bollards
//   - `rb` (small_boat rowboat): moored at pier -> cast off -> animated oars + oar splashes + outward heel
//   - `rb2` (small_boat rib): tall-quay climb-in -> high-speed S-curve (inward planing lean, bow trim, V-wake, spray) -> dock at pier & alight
//   - `pt` (big_boat patrol): offshore cruise with spinning radar & helmsman on deck
//   node pipeline/h3/motion-watercraft.mjs [--probe]
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, ensureDir } from "../lib/common.mjs";

const ENGINE = path.join(ROOT, "channel", "h3", "engine");
const imp = (f) => import(pathToFileURL(path.join(ENGINE, f)).href);
const KIT = pathToFileURL(path.join(ROOT, "channel", "atlas", "kit")).href + "/";

const OUT = path.join(ROOT, "episodes", "_h3_watercraft_test");
const DURATION = 21.0;
const RIG = "d";

const cast = {
  rig: RIG,
  actors: {
    rw: { height: 1, expr: "focused", jacket: "#3a506b", trousers: "#232931", shoes: "#3b2f27", beanie: "#d97724" },
    pl: { height: 1, expr: "focused", shirt: "#8c3b2f", trousers: "#1f242b", shoes: "#2c241e", cap: "#1f2b38" },
    sk: { height: 1, expr: "calm", jacket: "#283645", trousers: "#1a1f24", shoes: "#242424", cap: "#1c2733" },
  },
};

const prefabs = [
  {
    id: "harbor_water",
    type: "water",
    pos: [0, 0, 4],
    size: [96, 96],
    level: 0,
    depth: 5.5,
    style: "toon",
    sea: "swell",
    waveAmp: 0.14,
    gridStep: 1.4,
    color: "#3d748a",
    sky: "#cfe2ec",
    wind: [0.85, 0.55],
  },
  {
    id: "pier_dock",
    type: "pier",
    pos: [-7.5, 0, -2.5],
    topY: 0.36,
    waterBedY: -4.0,
    size: [3.2, 0.24, 12.0],
    yaw: 0,
    waterLevel: 0,
    color: "#8a6a4b",
  },
  {
    id: "city_quay",
    type: "quay",
    pos: [0, 0, -14.0],
    topY: 1.8,
    botY: -2.0,
    size: [30.0, 3.8, 6.0],
    waterSide: "+z",
    waterLevel: 0,
    bollardEvery: 6.5,
  },
];

// Vessels:
// 1) Rowboat moored starboard-side alongside pier_dock (-7.5 + 1.6 = -5.9 edge -> boat at x = -5.05)
const rb = {
  id: "rb",
  model: { id: "small_boat", variant: "rowboat", seed: 3 },
  variant: "rowboat",
  sea: "swell",
  waveAmp: 0.14,
  curve: true,
  round: 4,
  ease: "smooth",
  mooring: [{ t0: 0, t1: 4.1 }],
  path: [
    { t: 0, pos: [-4.88, -5.0] },
    { t: 4.2, pos: [-4.88, -5.0] },
    { t: 9.0, pos: [-2.2, 1.5] },
    { t: 14.5, pos: [2.8, 7.5] },
    { t: 20.5, pos: [7.5, 11.5] },
  ],
};

// 2) Planing RIB initially moored port-side against city_quay (z = -11 edge -> boat at z = -9.85, yaw +PI/2)
//    Planing S-curve out across harbor, then returns and berths port-side at pier_dock (-4.72, -1.0) by t=15.7.
const rb2 = {
  id: "rb2",
  model: { id: "small_boat", variant: "rib", seed: 7 },
  variant: "rib",
  sea: "swell",
  waveAmp: 0.14,
  curve: true,
  round: 5,
  ease: "smooth",
  mooring: [
    { t0: 0, t1: 6.1 },
    { t0: 15.8, t1: 21.0 },
  ],
  path: [
    { t: 0, pos: [3.2, -9.85] },
    { t: 6.2, pos: [3.2, -9.85] },
    { t: 8.6, pos: [12.0, -7.8] },
    { t: 10.8, pos: [15.0, 0.8] },
    { t: 12.8, pos: [6.0, 5.2] },
    { t: 14.6, pos: [-2.0, 2.2] },
    { t: 15.7, pos: [-4.72, -1.0], stop: true },
    { t: 21.0, pos: [-4.72, -1.0] },
  ],
};

// 3) Patrol big_boat cruising further out on +Z with spinning radar & helmsman
const pt = {
  id: "pt",
  model: { id: "big_boat", variant: "patrol", seed: 11 },
  variant: "patrol",
  sea: "swell",
  waveAmp: 0.14,
  curve: true,
  round: 6,
  mooring: false,
  path: [
    { t: 0, pos: [-14.0, 17.5] },
    { t: 10.5, pos: [0.0, 19.0] },
    { t: 21.0, pos: [14.0, 16.0] },
  ],
};

const world = {
  name: "H3 Watercraft Engine Showcase",
  background: "#cfe2ec",
  fog: { color: "#cfe2ec", near: 42, far: 145 },
  look: {
    mode: "cine",
    tone: "aces",
    exposure: 1.85,
    env: 0.45,
    ao: { radius: 0.35, intensity: 0.85 },
    bloom: { strength: 0.18, radius: 0.45, threshold: 1.25 },
    dof: null,
    vignette: 0.22,
  },
  lights: [
    { type: "hemisphere", sky: "#d8ecf5", ground: "#355563", intensity: 1.2 },
    {
      id: "sun",
      type: "directional",
      color: "#fff4e0",
      intensity: 2.35,
      pos: [24, 22, -12],
      target: [0, 0.5, 4],
      castShadow: true,
      shadowSize: 2048,
      shadowRadius: 2.5,
      bounds: [-28, 28, 28, -28],
      far: 90,
    },
  ],
  prefabs,
};

const actors = {
  rw: {
    motion: {
      start: { pos: [-7.2, -6.4], yaw: 0.45 },
      segs: [
        { t0: 0, clip: "idle_alert" },
        { t0: 0.2, clip: "walk", to: [-6.15, -5.0], arrive: 1.35, fade: 0.25 },
      ],
      board: [{ t: 1.4, vehicle: "rb", seat: "seat_driver" }],
    },
  },
  pl: {
    motion: {
      start: { pos: [3.2, -13.0], yaw: 0 },
      segs: [
        { t0: 0, clip: "idle_alert" },
        { t0: 1.6, clip: "walk", to: [3.2, -11.35], arrive: 2.95, fade: 0.25 },
        { t0: 19.2, clip: "walk", to: [-7.3, 1.5], arrive: 20.6, fade: 0.25 },
        { t0: 20.6, clip: "idle_alert", fade: 0.25 },
      ],
      board: [{ t: 3.0, vehicle: "rb2", seat: "seat_driver", dockAt: [3.2, -11.35] }],
      alight: [{ t: 16.4, dockAt: [-6.15, -1.0] }],
    },
  },
  sk: {
    motion: {
      start: { pos: [-14, 17.5], yaw: Math.PI / 2 },
      segs: [{ t0: 0, clip: "boat_stand_helm" }],
      ride: [{ t0: 0, t1: DURATION + 10, vehicle: "pt", seat: "helm", point: "pelvis" }],
      reach: [
        { t0: 0, t1: DURATION + 10, limb: "handL", target: { vehicle: "pt", point: "helm_l" }, fade: 0.1, hand: "grip" },
        { t0: 0, t1: DURATION + 10, limb: "handR", target: { vehicle: "pt", point: "helm_r" }, fade: 0.1, hand: "grip" },
      ],
    },
  },
};

const scene = {
  title: "H3 Watercraft Engine Test",
  duration: DURATION,
  capsuleRadius: 0.2,
  audio: {},
  vehicles: [rb, rb2, pt],
  camera: {
    fov: 42,
    shots: [
      // 1) Low pier boarding & rowing setup
      { t0: 0, t1: 4.0, fov: 40, pos0: [-9.2, 2.3, -9.2], pos1: [-8.6, 2.2, -8.4], look0: [-5.2, 0.5, -5.0], look1: [-4.8, 0.5, -4.8], ease: "smoothstep" },
      // 2) Tall 1.8 m concrete quay climb-down into RIB (over-water harbor angle)
      { t0: 4.0, t1: 7.4, fov: 42, pos0: [-2.2, 3.0, -6.2], pos1: [-1.0, 2.8, -6.0], look0: [3.2, 1.2, -10.4], look1: [4.0, 0.8, -9.8], ease: "smoothstep" },
      // 3) Planing RIB carving S-curve (inward heel, bow V-wake, spray) + rowboat mid-harbor
      { t0: 7.4, t1: 13.0, fov: 44, pos0: [19.5, 4.6, -10.0], pos1: [16.0, 5.2, 10.5], look0: [11.0, 0.4, -4.0], look1: [5.0, 0.4, 3.5], ease: "smoothstep" },
      // 4) Wide harbor sweep: patrol boat offshore (spinning radar) + rowboat oars + RIB approaching pier
      { t0: 13.0, t1: 16.0, fov: 46, pos0: [-12.0, 6.2, -6.5], pos1: [-10.5, 4.4, -5.5], look0: [1.0, 1.0, 8.0], look1: [-4.2, 0.5, -0.5], ease: "smoothstep" },
      // 5) RIB docks cleanly at pier, mooring line & pilot steps out onto timber deck
      { t0: 16.0, t1: DURATION, fov: 40, pos0: [-9.8, 2.5, -5.2], pos1: [-10.2, 2.5, -3.5], look0: [-5.4, 0.6, -1.0], look1: [-6.4, 0.9, 0.5], ease: "smoothstep" },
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
console.log(`[H3 WATERCRAFT] wrote ${OUT} (${DURATION}s, ${Object.keys(actors).length} actors, ${scene.vehicles.length} boats)`);

if (process.argv.includes("--probe")) {
  await imp("clips/index.js");
  const { prepareVehicles } = await imp("vehicle-geo.js");
  const V = await imp("motion-vehicle.js");
  const { compileSceneTracks, evalTrack, worldJoints } = await imp("motion-track.js");
  const { dimsForRig } = await imp("motion-ik.js");
  const { watercraftSpray } = await imp("watercraft-fx.js");

  const sc = JSON.parse(fs.readFileSync(path.join(OUT, "scene.json"), "utf8"));
  await prepareVehicles(sc, KIT);
  V.attachWatercraftEnv(sc, world);
  const VS = new Map(sc.vehicles.map((v) => [v.id, v]));
  const tracks = compileSceneTracks(sc, Object.entries(cast.actors), (id, cfg) => dimsForRig(RIG, cfg), null, world);

  let bad = 0;
  // 1) Buoyancy heave & wave motion check
  for (const vid of ["rb", "rb2", "pt"]) {
    const v = VS.get(vid);
    let minY = Infinity, maxY = -Infinity, nanCount = 0;
    for (let f = 0; f <= DURATION * 15; f++) {
      const F = V.vehicleFrame(v, f / 15);
      if (!Number.isFinite(F.pos.y) || !Number.isFinite(F.at.yaw)) nanCount++;
      minY = Math.min(minY, F.pos.y);
      maxY = Math.max(maxY, F.pos.y);
    }
    const heave = (maxY - minY) * 100;
    const flatFail = heave < 0.5 || nanCount > 0;
    if (flatFail) bad++;
    console.log(`  ${vid.padEnd(4)} heave=${heave.toFixed(1)} cm · nan=${nanCount} ${flatFail ? "FAIL_BUOYANCY" : "ok"}`);
  }

  // 2) Turn heel & joints check: planing RIB leans into S-curve, rowboat oars sweep, patrol radar spins
  const ribF = V.vehicleFrame(VS.get("rb2"), 9.5);
  const ribTurnOk = Math.abs(ribF.at.kappa) > 0.02 && Math.abs(ribF.at.roll) > 0.04;
  if (!ribTurnOk) bad++;
  const oarA = V.jointAt(VS.get("rb"), "oar_l", 7.0);
  const oarB = V.jointAt(VS.get("rb"), "oar_l", 7.8);
  const oarOk = Math.abs(oarA - oarB) > 5;
  if (!oarOk) bad++;
  const radA = V.jointAt(VS.get("pt"), "radar", 1.0);
  const radB = V.jointAt(VS.get("pt"), "radar", 5.0);
  const radOk = Math.abs(radB - radA) > 120;
  if (!radOk) bad++;
  console.log(`  rb2 turn heel=${(ribF.at.roll * 180 / Math.PI).toFixed(1)} deg (kappa=${ribF.at.kappa.toFixed(3)}) ${ribTurnOk ? "ok" : "FAIL_HEEL"}`);
  console.log(`  rb oar sweep=${Math.abs(oarB - oarA).toFixed(1)} deg ${oarOk ? "ok" : "FAIL_OAR"} · pt radar=${Math.abs(radB - radA).toFixed(0)} deg ${radOk ? "ok" : "FAIL_RADAR"}`);

  // 3) Particle spray check (bow + prop + oars)
  const spray = watercraftSpray(sc.vehicles, DURATION);
  const oarSplashes = spray.filter((s) => s.n >= 4).length;
  if (spray.length < 40 || oarSplashes < 4) bad++;
  console.log(`  watercraftSpray total=${spray.length} bursts (oar=${oarSplashes}) ${spray.length >= 40 ? "ok" : "FAIL_SPRAY"}`);

  // 4) Boarding hand reach gap & rider height checks
  for (const id of ["rw", "pl", "sk"]) {
    const tr = tracks.get(id);
    let maxGap = 0, gapAt = "", minAnkle = Infinity, maxAnkle = -Infinity;
    const reaches = (tr.reach || []).filter((r) => r.target && r.target.vehicle);
    for (let f = 0; f <= DURATION * 30; f++) {
      const t = f / 30;
      const J = worldJoints(tr, evalTrack(tr, t));
      minAnkle = Math.min(minAnkle, J.anLP.y, J.anRP.y);
      maxAnkle = Math.max(maxAnkle, J.anLP.y, J.anRP.y);
      for (const r of reaches) {
        if (t < r.t0 + r.fade || t > r.t1 - (r.fadeOut || 0)) continue;
        const v = VS.get(r.target.vehicle);
        const want = V.vehiclePoint(v, r.target.point, t);
        const got = J[r.limb === "handL" ? "haLP" : "haRP"];
        if (want && got) {
          const d = want.distanceTo(got);
          if (d > maxGap) { maxGap = d; gapAt = `${r.target.point}@${t.toFixed(2)}s`; }
        }
      }
    }
    const gapFail = maxGap > 0.08;
    if (gapFail) bad++;
    console.log(`  actor ${id.padEnd(3)} reach maxGap=${(maxGap * 100).toFixed(1)} cm (${gapAt || "n/a"}) · ankleY=[${minAnkle.toFixed(2)}..${maxAnkle.toFixed(2)}] ${gapFail ? "FAIL_REACH" : "ok"}`);
  }

  console.log(`[H3 WATERCRAFT PROBE] ${bad ? bad + " problem(s)" : "clean"}`);
  if (bad) process.exitCode = 1;
}
