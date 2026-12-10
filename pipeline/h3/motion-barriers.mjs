// Writes the H3 test stage `episodes/_h3_barriers_test/`: every zombie barrier/gap/hole/window reach clip
// (channel/h3/engine/clips/zombie-barriers.js) —
//   A) Door slit (`z_reach_door_slit`) + under-door / roller-shutter (`z_reach_under_door` -> `z_reach_under_grab` -> `z_reach_recoil_low`)
//   B) Wall holes: chest-high breach (`z_reach_wall_hole` -> `z_reach_recoil`) + low breach (`z_reach_low_hole`)
//   C) Boarded opening (`z_reach_boards`) + tall wall top (`z_reach_over_top`)
//   D) Car window (`z_glass_slap`, `z_reach_in_window`) with a City Kit sedan + driver inside
// Usage:
//   node pipeline/h3/motion-barriers.mjs
//   node pipeline/h3/motion-check.mjs episodes/_h3_barriers_test
//   node pipeline/h3/fight-check.mjs episodes/_h3_barriers_test
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, ensureDir } from "../lib/common.mjs";

const ENGINE = path.join(ROOT, "channel", "h3", "engine");
const imp = (f) => import(pathToFileURL(path.join(ENGINE, f)).href);
const KIT = pathToFileURL(path.join(ROOT, "channel", "atlas", "kit")).href + "/";

const { getClip } = await imp("clips/index.js");
const { dimsForRig } = await imp("motion-ik.js");
const { prepareVehicles } = await imp("vehicle-geo.js");

const OUT = path.join(ROOT, "episodes", "_h3_barriers_test");
const DURATION = 16;
const CUT = [4.0, 8.0, 12.0];

const ZLOOK = [{ shirt: "#8f8676" }, { coat: "#4d5257", hair: "messy_zombie", hairColor: "#282c26" }, { shirt: "#725056", hair: "curly_bun", hairColor: "#1d1714" }, { shirt: "#5f6b52" }];
const dead = (i) => ({ zombie: true, height: 0.98 + (i % 3) * 0.02, expr: "dead_snarl", trousers: ["#2d3548", "#2f3238", "#3a3530"][i % 3], shoes: "#4e3c2f", ...ZLOOK[i % 4] });
const cast = {
  rig: "d",
  actors: {
    lv_slit: { height: 1.0, coat: "#4a4038", trousers: "#1c1e23", shoes: "#3b2f27", hair: "crop", hairColor: "#2a2422", expr: "panic" },
    lv_under: { height: 0.99, hoodie: "#3a3e47", trousers: "#1c1e23", shoes: "#5d4737", cap: "#1d1f25", expr: "panic" },
    lv_hole: { height: 1.02, shirt: "#324c64", vest: "#1e242a", hair: "swept_crop", hairColor: "#282320", trousers: "#1c2530", shoes: "#22262b", melee: "bat", expr: "grim" },
    drv: { height: 0.98, shirt: "#5a6f86", trousers: "#2b2f36", shoes: "#3b2f27", hair: "crop", hairColor: "#3a2a20", expr: "panic" },
    ...Object.fromEntries(["z_slit", "z_under", "z_hole", "z_low", "z_boards", "z_over", "z_win1", "z_win2"].map((id, i) => [id, dead(i)])),
  },
};
const dimsOf = (id) => dimsForRig(cast.rig, cast.actors[id]);
const clip = (n) => getClip(n);
const before = (id, clipName, face) => +(face + clip(clipName).barrier.z * dimsOf(id).scale).toFixed(3);

const prefabs = [
  { type: "floor_plane", pos: [14, 0, 0], size: [80, 50], tex: "floorConcrete", repeat: [20, 12], color: "#566070" },
  { type: "wall_box", pos: [14, 5, -14], size: [80, 10, 0.2], tex: "wallHall", repeat: [12, 2] },
];
const box = (pos, size, color, extra = {}) => prefabs.push({ type: "wall_box", pos, size, tex: "wallHall", repeat: [1, 1], color, ...extra });

// --- A) Door slit + under roller shutter (z = -2)
box([-0.2, 1.4, -2.0], [3.2, 2.8, 0.16], "#6b737e", { openings: [{ x: 0.0, y: 0, w: 1.15, h: 2.24 }] });
prefabs.push({ id: "slit_door", type: "hinged_door", pos: [-0.2, 0, -2.0], width: 1.15, height: 2.24, hinge: "left", open: [[0, 0.24], [4, 0.24]] });
const SLIT_FACE = -1.92;

box([3.8, 1.4, -2.0], [3.6, 2.8, 0.16], "#6b737e", { openings: [{ x: 0.0, y: 0, w: 2.2, h: 2.25 }] });
prefabs.push({ id: "shutter_a", type: "roller_shutter", pos: [3.8, 1.125, -2.0], size: [2.2, 2.25, 0.12], open: 0.12, color: "#727f86" });
const SHUTTER_FACE = -1.94;

// --- B) Wall hole + low hole (z = -2)
box([8.4, 1.4, -2.0], [3.0, 2.8, 0.16], "#6d665f", { openings: [{ x: 0.0, y: 0.92, w: 0.82, h: 0.78 }] });
box([11.8, 1.4, -2.0], [2.8, 2.8, 0.16], "#6d665f", { openings: [{ x: 0.0, y: 0.12, w: 0.78, h: 0.62 }] });
const HOLE_FACE = -1.92;

// --- C) Boarded opening + tall wall top (z = -2)
box([16.0, 1.4, -2.0], [3.0, 2.8, 0.16], "#666b72", { openings: [{ x: 0.0, y: 0.55, w: 1.35, h: 1.55 }] });
// 3 wooden planks across the opening with clear gaps between them (proud of wall front -1.92, no coplanar overlap)
box([16.0, 0.78, -1.88], [1.5, 0.22, 0.05], "#6e5138");
box([16.0, 1.24, -1.88], [1.5, 0.22, 0.05], "#644830");
box([16.0, 1.72, -1.88], [1.5, 0.22, 0.05], "#72553c");
const BOARDS_FACE = -1.855;

const OVER_Y = clip("z_reach_over_top").barrier.y * dimsOf("z_over").scale;
box([19.8, OVER_Y / 2, -2.0], [2.6, OVER_Y, 0.18], "#5d646b");
const OVER_FACE = -1.91;

// --- D) Car window (sedan at x = 26, z = 0, facing +z)
const vehicles = [
  { id: "car1", model: { id: "car", variant: "sedan", seed: 2 }, curve: true, path: [{ t: 0, pos: [26.0, 0.0] }] },
];
const sVeh = { vehicles: vehicles.map((v) => ({ ...v, model: { ...v.model } })) };
await prepareVehicles(sVeh, KIT);

const actors = {};
const contacts = [];
const pose = (id, x, z, yaw, segs, extra = {}) => (actors[id] = { motion: { start: { pos: [x, z], yaw }, segs: typeof segs === "string" ? [{ t0: 0, clip: segs }] : segs, ...extra } });
const head = (id) => ({ actor: id, point: "head" });

// Bay A: door slit + under-door
pose("z_slit", -0.62, before("z_slit", "z_reach_door_slit", SLIT_FACE), Math.PI, "z_reach_door_slit", { look: [{ t0: 0, t1: DURATION, target: head("lv_slit"), weight: 0.85 }] });
pose("lv_slit", -0.15, -0.75, 0, [{ t0: 0, clip: "idle_alert" }, { t0: 1.2, clip: "startle_back", fade: 0.14 }, { t0: 1.75, clip: "cower", fade: 0.35 }], { look: [{ t0: 0, t1: DURATION, target: head("z_slit"), weight: 0.8 }] });

const underZ = before("z_under", "z_reach_under_door", SHUTTER_FACE);
pose("z_under", 3.8, underZ, Math.PI, [
  { t0: 0, clip: "z_reach_under_door" },
  { t0: 1.5, clip: "z_reach_under_grab", fade: 0.12 },
  { t0: 2.75, clip: "z_reach_recoil_low", fade: 0.1 },
  { t0: 3.53, clip: "z_reach_under_door", fade: 0.2 },
], { look: [{ t0: 0, t1: DURATION, target: { actor: "lv_under", point: "footL" }, weight: 0.7 }] });
pose("lv_under", 3.8, -1.05, 0, [{ t0: 0, clip: "idle_alert" }, { t0: 1.9, clip: "startle_back", fade: 0.12 }, { t0: 2.5, clip: "backpedal", to: [3.8, -0.3], arrive: 3.8, fade: 0.25 }]);

// Bay B: wall hole (with recoil) + low hole
pose("z_hole", 8.4, before("z_hole", "z_reach_wall_hole", HOLE_FACE), Math.PI, [
  { t0: 0, clip: "z_reach_wall_hole" },
  { t0: 5.8, clip: "z_reach_recoil", fade: 0.08 },
  { t0: 6.55, clip: "z_reach_wall_hole", fade: 0.25 },
], { look: [{ t0: 0, t1: DURATION, target: head("lv_hole"), weight: 0.85 }] });
pose("lv_hole", 8.4, -0.75, 0, [{ t0: 0, clip: "brace" }, { t0: 5.2, clip: "bat_side", fade: 0.12 }, { t0: 6.0, clip: "brace", fade: 0.25 }], { look: [{ t0: 4.0, t1: DURATION, target: head("z_hole"), weight: 0.8 }] });

pose("z_low", 11.8, before("z_low", "z_reach_low_hole", HOLE_FACE), Math.PI, "z_reach_low_hole");

// Bay C: boarded opening + tall wall top
pose("z_boards", 16.0, before("z_boards", "z_reach_boards", BOARDS_FACE), Math.PI, "z_reach_boards");
pose("z_over", 19.8, before("z_over", "z_reach_over_top", OVER_FACE), Math.PI, "z_reach_over_top");

// Bay D: car window slap + window reach-in
pose("drv", 26.0, 0.0, 0, "sit_drive", { ride: [{ vehicle: "car1", seat: "driver", t0: 0, t1: DURATION }] });
const carBox = sVeh.vehicles[0]._geo?.size || [1.85, 1.45, 4.4];
const sideX = carBox[0] * 0.5 + 0.03;
pose("z_win1", +(26.0 + sideX + clip("z_glass_slap").barrier.z * dimsOf("z_win1").scale).toFixed(3), -0.35, -Math.PI / 2, "z_glass_slap", { look: [{ t0: 0, t1: DURATION, target: head("drv"), weight: 0.8 }] });
pose("z_win2", +(26.0 - sideX - clip("z_reach_in_window").barrier.z * dimsOf("z_win2").scale).toFixed(3), 0.15, Math.PI / 2, "z_reach_in_window", { look: [{ t0: 0, t1: DURATION, target: head("drv"), weight: 0.85 }] });

const cam = (t0, t1, pos0, look0, pos1 = pos0, look1 = look0, fov = 42) => ({ t0, t1, fov, pos0, pos1, look0, look1, ease: "smoothstep" });
const scene = {
  title: "H3 barrier reach set: slit, under-door, holes, boards, wall-top, car windows",
  duration: DURATION,
  capsuleRadius: 0.2,
  audio: {},
  vehicles,
  camera: {
    fov: 42,
    shots: [
      cam(0, CUT[0], [-2.2, 2.2, 2.8], [2.0, 0.8, -1.7], [-1.8, 2.1, 2.5], [2.4, 0.8, -1.7]),
      cam(CUT[0], CUT[1], [6.6, 2.2, 2.8], [10.1, 0.8, -1.7], [7.0, 2.1, 2.5], [10.3, 0.8, -1.7]),
      cam(CUT[1], CUT[2], [14.4, 2.3, 3.0], [17.8, 1.1, -1.7], [14.8, 2.2, 2.8], [18.1, 1.1, -1.7]),
      cam(CUT[2], DURATION, [23.2, 2.3, 3.6], [26.0, 0.9, 0.0], [23.6, 2.1, 3.3], [26.0, 0.9, 0.0]),
    ],
  },
  actors,
  contacts,
};

const world = {
  name: "H3 barrier reach test (night lot, cine look)",
  background: "#070b12",
  fog: { color: "#0a111c", density: 0.03 },
  look: { mode: "cine", tone: "aces", exposure: 1.08, env: 0.16, ao: { radius: 0.35, intensity: 1 }, bloom: { strength: 0.3, radius: 0.6, threshold: 1.12 }, dof: null, vignette: 0.35 },
  textures: { floorConcrete: { file: "common/floor_concrete.jpg", repeatX: 1, repeatY: 1 }, wallHall: { file: "common/wall_corridor.jpg", repeatX: 1, repeatY: 1 } },
  lights: [
    { type: "hemisphere", sky: "#6a84b4", ground: "#1b1f2a", intensity: 0.62 },
    { id: "key", type: "directional", color: "#ffe9d2", intensity: 1.9, pos: [20, 11, 13], target: [12, 0.9, 0], castShadow: true, shadowSize: 4096, shadowRadius: 4, bounds: [-30, 30, 14, -14], far: 50 },
    { id: "rimCool", type: "directional", color: "#7fa6ff", intensity: 2.6, pos: [12, 4.2, -3], target: [12, 1, 0.5] },
  ],
  fx: {},
  prefabs,
};

ensureDir(OUT);
const write = (name, data) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(data, null, 1) + "\n", "utf8");
write("world.json", world);
write("cast.json", cast);
write("scene.json", scene);
console.log(`[H3 BARRIERS] wrote ${OUT} (${DURATION}s, ${Object.keys(cast.actors).length} actors)`);
