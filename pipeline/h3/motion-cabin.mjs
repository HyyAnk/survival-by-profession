// Writes the H3 modular aircraft cabin interior test stage `episodes/_h3_cabin_test/`:
//   - Modular narrowbody `aircraft_cabin` prefab (cockpit with glowing MFDs & yokes, forward galley, 8 passenger rows 3+3,
//     overhead luggage bins, cutaway `hideSides: ["right", "ceiling"]` for crisp clear exterior-side photography).
//   - Synchronized moving `galley_cart` pushed down the central aisle by flight attendant (`cabin_cart_push`), followed by
//     `cabin_bin_reach` & `cabin_serve`, cockpit crew (`plane_sit_pilot`), and passengers (`cabin_sit_passenger` -> `cabin_brace`).
// Usage:
//   node pipeline/h3/motion-cabin.mjs --probe
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, ensureDir } from "../lib/common.mjs";

const ENGINE = path.join(ROOT, "channel", "h3", "engine");
const imp = (f) => import(pathToFileURL(path.join(ENGINE, f)).href);

const OUT = path.join(ROOT, "episodes", "_h3_cabin_test");
const DURATION = 14.0;
const RIG = "d";

const cast = {
  rig: RIG,
  actors: {
    pilot: { height: 1.0, expr: "focused", jacket: "#1d2735", trousers: "#181d24", shoes: "#151518", cap: "#1c2533" },
    copilot: { height: 1.0, expr: "focused", jacket: "#1d2735", trousers: "#181d24", shoes: "#151518" },
    attendant: { height: 0.96, expr: "calm", jacket: "#234a78", trousers: "#1c2638", shoes: "#1e1a1c", hair: "bun", hairColor: "#1d1816" },
    pax1: { height: 1.0, expr: "neutral", hoodie: "#7d5438", trousers: "#252932", shoes: "#27211d", hair: "crop", hairColor: "#2e241f" },
    pax2: { height: 0.95, expr: "neutral", sweater: "#486b58", trousers: "#20242c", shoes: "#1c1c20", hair: "bob", hairColor: "#36221b" },
  },
};

// Rows = 8, pitch = 0.86 => zStart = -3.84, zPassEnd = +3.84, galley = +3.84..+5.49, cockpit = +5.49..+7.94
// Row z coordinates: zStart + 0.55 + r * 0.86 => r=0:-3.29, r=2:-1.57, r=5:+1.01
const zCart0 = 2.9;
const zCart1 = -2.1;

const world = {
  id: "cabin_test",
  sky: { preset: "dusk", wind: [0.1, 0.0] },
  prefabs: [
    {
      id: "cabin1",
      type: "aircraft_cabin",
      pos: [0, 0, 0],
      layout: "narrowbody",
      rows: 8,
      pitch: 0.86,
      cockpit: true,
      galley: true,
      cockpitDoorOpen: true,
      hideSides: ["right", "ceiling"],
    },
    {
      id: "cart1",
      type: "galley_cart",
      pos: [0, 0, zCart0],
      yaw: Math.PI,
      path: [
        [0.0, 0, 0, zCart0, Math.PI],
        [2.0, 0, 0, zCart0, Math.PI],
        [8.4, 0, 0, zCart1, Math.PI],
        [DURATION, 0, 0, zCart1, Math.PI],
      ],
    },
  ],
};

// Actor positions synced inside the cabin aisle & seats
const zPilotSeat = 3.84 + 1.65 + 0.98;
const actors = {
  pilot: {
    motion: {
      start: { pos: [-0.56, zPilotSeat], yaw: 0 },
      segs: [{ t0: 0, t1: DURATION, clip: "plane_sit_pilot" }],
    },
  },
  copilot: {
    motion: {
      start: { pos: [0.56, zPilotSeat], yaw: 0 },
      segs: [{ t0: 0, t1: DURATION, clip: "plane_sit_pilot" }],
    },
  },
  attendant: {
    motion: {
      start: { pos: [0, zCart0 + 0.68], yaw: Math.PI },
      segs: [
        { t0: 0.0, t1: 2.0, clip: "cabin_safety_brief" },
        {
          t0: 2.0, t1: 8.4, clip: "cabin_cart_push", fade: 0.25,
          to: [0, zCart1 + 0.68], ease: "linear",
        },
        { t0: 8.4, t1: 10.8, clip: "cabin_bin_reach", fade: 0.22, yaw: Math.PI * 0.5 },
        { t0: 10.8, t1: DURATION, clip: "cabin_serve", fade: 0.22, yaw: Math.PI * 0.5 },
      ],
    },
  },
  pax1: {
    motion: {
      start: { pos: [-0.95, -1.57], yaw: 0 },
      segs: [
        { t0: 0.0, t1: 11.0, clip: "cabin_sit_passenger" },
        { t0: 11.0, t1: DURATION, clip: "cabin_brace", fade: 0.3 },
      ],
    },
  },
  pax2: {
    motion: {
      start: { pos: [0.95, 1.01], yaw: 0 },
      segs: [
        { t0: 0.0, t1: 11.0, clip: "cabin_sit_passenger" },
        { t0: 11.0, t1: DURATION, clip: "cabin_brace", fade: 0.3 },
      ],
    },
  },
};

const cam = (t0, t1, pos0, look0, pos1 = pos0, look1 = look0, fov = 44) => ({
  t0, t1, follow: "pan", ease: "smooth", fov, pos0, look0, pos1, look1,
});

const scene = {
  id: "cabin_test",
  duration: DURATION,
  audio: {},
  camera: {
    fov: 44,
    shots: [
      // Shot 1: Cutaway side-elevated cabin overview (right wall + ceiling hidden cleanly)
      cam(0.0, 6.0, [5.8, 2.35, -1.2], [0.0, 1.05, 0.8], [5.4, 2.20, 0.2], [0.0, 1.05, 1.2], 44),
      // Shot 2: Starboard cutaway closer on aisle service, overhead bin reach & tray serve
      cam(6.0, 11.0, [4.2, 1.75, -0.8], [0.0, 1.10, -1.4], [3.8, 1.65, -2.6], [-0.2, 1.15, -1.4], 42),
      // Shot 3: Cockpit yoke flight deck + passenger brace cut
      cam(11.0, DURATION, [3.6, 1.68, 5.2], [0.0, 1.02, 6.8], [4.2, 1.75, 2.2], [-0.4, 0.92, 0.2], 42),
    ],
  },
  actors,
  vehicles: [],
  fx: [],
  overlays: {
    situationBars: [
      { t0: 0.2, t1: 5.8, location: "CABIN CUTAWAY", label: "AISLE SERVICE & GALLEY CART" },
      { t0: 6.2, t1: 10.8, location: "ROW 12", label: "OVERHEAD BIN & CABIN SERVE" },
      { t0: 11.2, t1: 13.8, location: "FLIGHT DECK", label: "PILOT YOKE & BRACE POSITIONS" },
    ],
  },
};

ensureDir(OUT);
const write = (name, data) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(data, null, 2) + "\n", "utf8");
write("world.json", world);
write("cast.json", cast);
write("scene.json", scene);
console.log(`[H3 CABIN TEST] wrote ${OUT} (${DURATION}s, ${Object.keys(actors).length} actors)`);

if (process.argv.includes("--probe")) {
  await imp("clips/index.js");
  const { buildWorldPrefabs } = await imp("prefabs.js");
  const { createWorldColliders } = await imp("colliders.js");
  const { compileSceneTracks, rootAt } = await imp("motion-track.js");
  const { dimsForRig } = await imp("motion-ik.js");
  const THREE = await import(pathToFileURL(path.join(ROOT, "channel", "h3", "vendor", "three.module.js")).href);

  let bad = 0;
  const fail = (msg) => { bad++; console.error(`  [FAIL] ${msg}`); };
  const ok = (msg) => console.log(`  [OK]   ${msg}`);

  // 1. Prefab build & WorldColliders verification
  const gScene = new THREE.Scene();
  const colliders = createWorldColliders();
  const ctx = {
    scene: gScene,
    colliders,
    toonMat: ({ color }) => new THREE.MeshBasicMaterial({ color: color ?? 0x808080 }),
  };
  const built = buildWorldPrefabs(ctx, world.prefabs);
  const cab = built.byId?.get("cabin1");
  const cart = built.byId?.get("cart1");
  const nCols = colliders.map ? colliders.map.size : 0;
  if (!cab || !cart || nCols < 17) fail(`missing cabin/cart prefab or colliders (boxes=${nCols})`);
  else ok(`built cabin1 (cutaway hideSides=[right, ceiling]) & cart1 · colliders=${nCols}`);

  // 2. Cart & attendant synchronized position across aisle push
  const castEntries = Object.entries(cast.actors).map(([id, cfg]) => ({ id, cfg }));
  const tracks = compileSceneTracks(scene, castEntries, (id, cfg) => dimsForRig(RIG, cfg), null, world);
  const attTr = tracks.get("attendant");
  let maxGap = 0;
  for (let t = 2.0; t <= 8.4; t += 0.25) {
    cart.update(t);
    const attRoot = rootAt(attTr, t);
    const gap = Math.hypot(attRoot.x - cart.group.position.x, attRoot.z - cart.group.position.z);
    maxGap = Math.max(maxGap, gap);
  }
  if (maxGap > 0.85) fail(`attendant drifted too far from galley_cart (${maxGap.toFixed(2)} m)`);
  else ok(`galley_cart synced with attendant push (center distance=${maxGap.toFixed(2)} m)`);

  // 3. All 5 actor tracks smooth & continuous
  for (const [aid, tr] of tracks.entries()) {
    let maxStep = 0, prev = null;
    for (let t = 0; t <= DURATION; t += 1 / 30) {
      const e = rootAt(tr, t);
      if (prev) maxStep = Math.max(maxStep, Math.hypot(e.x - prev.x, e.y - prev.y, e.z - prev.z));
      prev = e;
    }
    if (maxStep > 0.45) fail(`actor ${aid} jumped ${maxStep.toFixed(2)} m in 1 frame`);
    else ok(`actor ${aid} continuous (maxStep=${(maxStep * 100).toFixed(1)} cm/f)`);
  }

  if (bad > 0) process.exit(1);
  console.log("[H3 CABIN PROBE] ALL CLEAN");
}
