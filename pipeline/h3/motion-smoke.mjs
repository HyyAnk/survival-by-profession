// Writes the H3 FX cluster-2 demo stage `episodes/_h3_smoke_test/` (docs/h3-fx-roadmap.md F2, 2026-12-10):
//   1) a room: smoke rolls in under the ceiling from the burning corridor behind the back door and the layer comes down;
//      `you` covers the mouth with a sleeve and coughs once the head is in it, stoops, then gets down and crawls out
//      under it (the cough stops once the head is clear) — ash and embers in the air;
//   2) a street at dusk: `lh` lobs a smoke grenade (pop, hiss, a cloud the dead walk into and out of); a tear gas canister
//      lands by two people — one bends over coughing, the other covers up and walks off; steam off a vent; a blast at
//      the end sends a ring of dust rolling out through the street.
//   node pipeline/h3/motion-smoke.mjs     then: node pipeline/h3/build.mjs episodes/_h3_smoke_test --skip-check
//                                           node pipeline/h3/snapshot.mjs episodes/_h3_smoke_test --at "2,5,8,10.5,13,15.5,17.5,20.5,22.5"
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, ensureDir } from "../lib/common.mjs";

const ENGINE = path.join(ROOT, "channel", "h3", "engine");
const imp = (f) => import(pathToFileURL(path.join(ENGINE, f)).href);
const { getClip } = await imp("clips/index.js");
const { dimsForRig } = await imp("motion-ik.js");

const OUT = path.join(ROOT, "episodes", "_h3_smoke_test");
const R = Math.PI / 2;
const DURATION = 24;
const ROOM = { x0: -14, x1: -6, z0: -3, z1: 3, ceil: 2.8 };

const Z = ["z1", "z2", "z3", "z4", "z5"];
const ZAT = { z1: [23.5, -1.2], z2: [25.0, 0.9], z3: [27.0, -0.2], z4: [24.2, 2.6], z5: [28.5, 1.6] };
const cast = {
  rig: "d",
  actors: {
    you: { height: 1, hoodie: "#a4462e", trousers: "#1c1e23", shoes: "#5d4737", cap: "#1d1f25", expr: "focused" },
    lh: { height: 1.0, coat: "#4a4038", trousers: "#1c1e23", shoes: "#3b2f27", hair: "crop", hairColor: "#2a2422", expr: "focused" },
    p1: { height: 0.98, shirt: "#3f6f8f", trousers: "#2a2d33", shoes: "#3b2f27", hair: "bob", hairColor: "#3a2a20", expr: "focused" },
    p2: { height: 1.02, jacket: "#6b5a3a", trousers: "#23262b", shoes: "#2f2a26", hair: "crop", hairColor: "#1c1a18", expr: "focused" },
    ...Object.fromEntries(Z.map((id, i) => [id, {
      zombie: true, height: 0.97 + (i % 3) * 0.025, expr: "dead_snarl", trousers: ["#2d3548", "#2f3238", "#3a3530"][i % 3], shoes: "#4e3c2f",
      ...[{ shirt: "#8f8676" }, { coat: "#4d5257", hair: "messy_zombie", hairColor: "#282c26" }, { shirt: "#725056" }, { shirt: "#5f6b52" }][i % 4],
    }])),
  },
};

const wall = (pos, size, extra = {}) => ({ type: "wall_box", pos, size, tex: "wallHall", repeat: [Math.max(1, Math.round(Math.max(size[0], size[2]) / 3)), 1], cast: true, ...extra });
const world = {
  name: "H3 FX cluster-2 demo (smoke room, smoke grenade, tear gas, dust wave)",
  background: "#5d6684",
  fog: { color: "#7d8496", density: 0.032 },
  look: { mode: "cine", tone: "aces", exposure: 1.05, env: 0.2, ao: { radius: 0.35, intensity: 1 }, bloom: { strength: 0.45, radius: 0.6, threshold: 1.0 }, dof: null, vignette: 0.34 },
  textures: { floorConcrete: { file: "common/floor_concrete.jpg", repeatX: 1, repeatY: 1 }, wallHall: { file: "common/wall_corridor.jpg", repeatX: 1, repeatY: 1 } },
  lights: [
    { type: "hemisphere", sky: "#a3aec8", ground: "#3a342e", intensity: 0.7 },
    { id: "sun", type: "directional", color: "#ffb07a", intensity: 1.45, pos: [16, 5.5, 10], target: [4, 0.5, 0], castShadow: true, shadowSize: 4096, shadowRadius: 3, bounds: [-30, 30, 18, -18], far: 70 },
    { id: "rimCool", type: "directional", color: "#7f9cd8", intensity: 0.7, pos: [-12, 5, -10], target: [2, 1, 0] },
  ],
  fx: {},
  prefabs: [
    { type: "floor_plane", pos: [8, 0, 0], size: [160, 110], tex: "floorConcrete", repeat: [36, 25], color: "#6a6f78" },
    // the room: back wall (a door to the burning corridor), side walls (the way out on the right), a ceiling slab
    wall([-10, ROOM.ceil / 2, ROOM.z0 - 0.1], [8.0, ROOM.ceil, 0.2], { openings: [{ x: -1, y: 0, w: 1.1, h: 2.2 }] }),
    wall([ROOM.x0 - 0.1, ROOM.ceil / 2, 0], [0.2, ROOM.ceil, 6.4]),
    wall([ROOM.x1 + 0.1, ROOM.ceil / 2, 0], [0.2, ROOM.ceil, 6.4], { openings: [{ x: 0, y: 0, w: 1.2, h: 2.2 }] }),
    wall([-10, ROOM.ceil + 0.1, 0], [8.4, 0.2, 6.4], { tex: undefined, color: "#6a6c70" }),
    // the front wall (the cameras are inside) and a wall across the way out (no street seen through the door)
    wall([-10, ROOM.ceil / 2, ROOM.z1 + 0.1], [8.0, ROOM.ceil, 0.2]),
    wall([-3.6, 1.5, 0], [0.2, 3, 6.4]),
    // the corridor behind it
    wall([-10, 1.525, -6.3], [8.4, 3.05, 0.2]),
    wall([-10, 3.15, -4.75], [8.4, 0.2, 3.1], { tex: undefined, color: "#3a3d42" }),
    // the street's far side
    wall([12, 3, -8.5], [34, 6, 0.3], { cast: false }),
    wall([30, 3.5, 4], [0.3, 7, 24], { cast: false }),
    // a street vent (the steam comes up through it): a low dark grate 10 mm off the ground
    { type: "wall_box", pos: [7.6, 0.035, 3.6], size: [0.7, 0.05, 0.45], color: "#24262a" },
  ],
};

const speedOf = (clipName, id) => {
  const c = getClip(clipName);
  const D = dimsForRig(cast.rig, cast.actors[id]);
  return (c.stride / c.dur) * D.k * D.scale;
};
const actors = {};
// the dead in the street: shambling in toward -x the whole time (they walk into the smoke cloud and out of it)
Z.forEach((id, i) => {
  const [x, z] = ZAT[id], v = speedOf("z_shamble", id) * 0.8, t0 = 0.3 + i * 0.17, endX = x - v * (DURATION - t0);
  actors[id] = { motion: { start: { pos: [x, z], yaw: -R }, segs: [{ t0: 0, clip: "z_idle" }, { t0, clip: "z_shamble", to: [endX, z], arrive: DURATION + 0.01, fade: 0.4 }] } };
});
// the room: watches the smoke come in, walks for the door, stoops, gets down and crawls out under the layer
actors.you = { motion: { start: { pos: [-12.3, 1.5], yaw: Math.PI * 0.92 }, segs: [
  { t0: 0, clip: "idle_alert" },
  { t0: 3.0, clip: "walk", to: [-10.4, 0.7], fade: 0.4 },
  { t0: 5.4, clip: "sneak_mocap", to: [-9.0, 0.4], fade: 0.5 },
  { t0: 7.6, clip: "crawl_hands_knees", to: [-5.6, 0.1], arrive: 7.6 + 3.5 / 0.41, fade: 0.6 },
] } };
// the street
actors.lh = { motion: { start: { pos: [5.6, 0.6], yaw: R }, segs: [{ t0: 0, clip: "idle_alert" }] } };
actors.p1 = { motion: { start: { pos: [9.4, -3.9], yaw: -R * 0.55 }, segs: [{ t0: 0, clip: "idle_alert" }] } };
actors.p2 = { motion: { start: { pos: [10.5, -4.5], yaw: R * 1.1 }, segs: [{ t0: 0, clip: "idle_alert" }, { t0: 16.4, clip: "walk", to: [6.2, -6.4], fade: 0.4 }, { t0: 20.6, clip: "idle_alert", face: [10, -4], fade: 0.5 }] } };

const cam = (t0, t1, pos0, look0, pos1 = pos0, look1 = look0, fov = 44) => ({ t0, t1, fov, pos0, pos1, look0, look1, ease: "smoothstep" });
const scene = {
  title: "H3 FX cluster-2 demo",
  duration: DURATION,
  capsuleRadius: 0.2,
  audio: {},
  fxWind: [0.3, 0.05],
  camera: {
    fov: 44,
    shots: [
      // (in the room's open front, low: the smoke rolling in along the ceiling from the back door)
      cam(0, 5.6, [-7.0, 0.95, 2.6], [-11.2, 1.6, -2.2], [-7.2, 0.92, 2.5], [-11.0, 1.55, -2.0], 58),
      // (closer, low: covering up, stooping, down on the floor under the layer)
      cam(5.6, 11.0, [-6.5, 0.55, 2.4], [-10.2, 0.8, -0.6], [-6.5, 0.5, 2.3], [-9.2, 0.6, -0.4], 52),
      // (the street from behind lh: the throw, the pop, the cloud; the tear gas landing on the left)
      cam(11.0, 16.0, [2.4, 2.2, 5.4], [12.0, 0.9, -1.6], [2.8, 2.15, 5.1], [12.2, 0.9, -1.7], 48),
      // (the two in the gas)
      cam(16.0, 19.6, [6.2, 1.5, 0.6], [10.0, 1.0, -4.0], [6.4, 1.5, 0.4], [9.6, 1.0, -4.3], 44),
      // (high and wide: the blast, the ring of dust rolling out through the street and the smoke)
      cam(19.6, DURATION, [3.0, 6.4, 11.5], [15.0, 0.2, 0.0], [3.4, 6.2, 11.0], [15.0, 0.2, 0.0], 46),
    ],
  },
  actors,
  contacts: [],
  shots: [],
  fx: [
    // the room
    { kind: "fire", at: [-11.2, -5.3], t: 0, w: 0.9, h: 1.3, smoke: false },
    { kind: "room_smoke", box: [ROOM.x0, ROOM.z0, ROOM.x1, ROOM.z1], ceil: ROOM.ceil, from: [-11, ROOM.z0], t: 0, pre: 1.6, speed: 2.0, fill: 6, low: 1.25, dark: 0.15 },
    { kind: "motes", type: "embers", box: [-12.0, -3.0, -10.0, -1.6], y: [0.3, 2.2], n: 22 },
    { kind: "motes", type: "dust", box: [ROOM.x0 + 0.3, ROOM.z0 + 0.3, ROOM.x1 - 0.3, ROOM.z1 - 0.3], y: [0.2, 2.4], n: 60 },
    // the street
    { kind: "steam", at: [7.6, 3.6], t: 0, w: 0.5, rate: 6 },
    { kind: "smoke_grenade", by: "lh", t: 12.0, to: [13.2, 0.4], dur: 14, spread: 4.2 },
    { kind: "tear_gas", from: [21, 1.7, -7.5], t: 13.2, to: [10.6, -3.0], dur: 12 },
    { kind: "explosion", at: [19.6, 1.9], t: 20.2, size: 0.8, debris: 10, linger: 5, wave: { r: 8, speed: 7 }, zones: { r: 1.4, r2: 3.0, r3: 6 }, burn: false },
    { kind: "motes", type: "ash", box: [3, -7, 24, 7], y: [0.1, 4.5], n: 130, t: 20.4 },
  ],
};

ensureDir(OUT);
const write = (name, data) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(data, null, 1) + "\n", "utf8");
write("world.json", world);
write("cast.json", cast);
write("scene.json", scene);
console.log(`[H3 SMOKE TEST] wrote ${OUT} (${DURATION}s, ${Object.keys(cast.actors).length} actors, ${scene.fx.length} fx events)`);
