// Writes the H3 FX cluster-1 demo stage `episodes/_h3_fire_test/` (docs/h3-fx-roadmap.md F1 / F3 / F4, 2026-12-10):
//   a night lot, twelve of the dead coming in from the right. `you` lobs a grenade into the first group (an arc, a hop,
//   a roll, the blast); then a molotov in front of the second group (the bottle spins with its rag alight, smashes, a pool
//   of fire — the two in it burn and go down, the ones behind turn away); `lh` has poured a strip of fuel across the lot,
//   lit at 11 s — the fire front runs along it, the dead on it burn, the ones near it turn back.
//   node pipeline/h3/motion-fire.mjs     then: node pipeline/h3/build.mjs episodes/_h3_fire_test --skip-check
//                                          node pipeline/h3/snapshot.mjs episodes/_h3_fire_test --at "2,3.9,7.3,8,11.5,13,16"
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, ensureDir } from "../lib/common.mjs";

const ENGINE = path.join(ROOT, "channel", "h3", "engine");
const imp = (f) => import(pathToFileURL(path.join(ENGINE, f)).href);
const { getClip } = await imp("clips/index.js");
const { dimsForRig } = await imp("motion-ik.js");

const OUT = path.join(ROOT, "episodes", "_h3_fire_test");
const R = Math.PI / 2;
const DURATION = 18;
const GRENADE = { t: 1.6, to: [6.6, -3.4], fuse: 2.2 };
const MOLOTOV = { t: 6.4, to: [3.8, 1.8] };
const STRIP = { x0: 0.9, x1: 1.9, z0: -5.4, z1: 5.0, ignite: 11.0, from: [1.4, -5.2], speed: 3.5 };

// where each of the dead is at a given time (toward -x): the grenade group and the molotov group shamble in from the start;
// the strip group was stirred by the blast — it comes on at the chase pace (160 %) from far off, from `go` s; on the charge it
// does not turn from the fire (z10 is `timid`: it does)
const AT = {
  z1: [[6.4, -3.0], 3.8], z2: [[7.6, -4.2], 3.8], z3: [[11.2, -1.0], 3.8],
  z4: [[3.95, 1.55], 7.35], z5: [[4.5, 2.45], 7.35], z6: [[6.9, 1.2], 7.35], z7: [[7.2, 2.9], 7.35],
  z8: [[1.4, -3.4], 12.0, 5.4], z9: [[1.4, -0.4], 12.7, 5.9], z10: [[3.2, -1.8], 11.0, 5.3], z11: [[3.5, 6.0], 11.0], z12: [[1.4, 4.4], 14.0, 6.6],
};
const Z = Object.keys(AT);
const cast = {
  rig: "d",
  actors: {
    you: { height: 1, hoodie: "#a4462e", trousers: "#1c1e23", shoes: "#5d4737", cap: "#1d1f25", backpack: "#4b4737", expr: "focused" },
    lh: { height: 1.0, coat: "#4a4038", trousers: "#1c1e23", shoes: "#3b2f27", hair: "crop", hairColor: "#2a2422", expr: "focused" },
    ...Object.fromEntries(Z.map((id, i) => [id, {
      zombie: true, ...(id === "z10" ? { timid: true } : {}), height: 0.97 + (i % 3) * 0.025, expr: "dead_snarl", trousers: ["#2d3548", "#2f3238", "#3a3530"][i % 3], shoes: "#4e3c2f",
      ...[{ shirt: "#8f8676" }, { coat: "#4d5257", hair: "messy_zombie", hairColor: "#282c26" }, { shirt: "#725056", hair: "curly_bun", hairColor: "#1d1714" }, { shirt: "#5f6b52" }][i % 4],
    }])),
  },
};

const world = {
  name: "H3 FX cluster-1 demo (night lot: grenade, molotov, fuel strip)",
  background: "#05080e",
  fog: { color: "#0a1019", density: 0.03 },
  look: { mode: "cine", tone: "aces", exposure: 1.05, env: 0.12, ao: { radius: 0.35, intensity: 1 }, bloom: { strength: 0.5, radius: 0.65, threshold: 1.0 }, dof: null, vignette: 0.38 },
  textures: { floorConcrete: { file: "common/floor_concrete.jpg", repeatX: 1, repeatY: 1 }, wallHall: { file: "common/wall_corridor.jpg", repeatX: 1, repeatY: 1 } },
  lights: [
    { type: "hemisphere", sky: "#4f6690", ground: "#15181f", intensity: 0.45 },
    { id: "moon", type: "directional", color: "#9db6e8", intensity: 1.1, pos: [-6, 12, 10], target: [3, 0.8, 0], castShadow: true, shadowSize: 4096, shadowRadius: 4, bounds: [-22, 22, 14, -14], far: 46 },
    { id: "rimCool", type: "directional", color: "#7fa6ff", intensity: 1.4, pos: [12, 4, -8], target: [4, 1, 0] },
  ],
  fx: {},
  prefabs: [
    { type: "floor_plane", pos: [4, 0, 18], size: [90, 86], tex: "floorConcrete", repeat: [20, 20], color: "#4d5563" },
    { type: "wall_box", pos: [4, 5, -15], size: [70, 10, 0.2], tex: "wallHall", repeat: [10, 2] },
  ],
};

const speedOf = (clipName, id) => {
  const c = getClip(clipName);
  const D = dimsForRig(cast.rig, cast.actors[id]);
  return (c.stride / c.dur) * D.k * D.scale;
};
const h = (i, n) => {
  const x = Math.sin((i + 1) * n) * 43758.5453;
  return x - Math.floor(x);
};
const WALK_FROM = 0.3, STOP_X = -0.6;
const actors = {};
Z.forEach((id, i) => {
  const [[x, z], T, go] = AT[id], gait = go ? "z_chase" : "z_shamble", v = speedOf(gait, id) * (go ? 0.95 : 0.8), t0 = go ?? WALK_FROM + h(i, 3.3) * 0.25;
  const start = [x + v * (T - t0), z];
  const endX = Math.max(STOP_X, start[0] - v * (DURATION - t0));
  actors[id] = { motion: { start: { pos: start, yaw: -R }, segs: [
    { t0: 0, clip: go ? "z_wander" : "z_idle", ...(go ? { to: [start[0] + 0.6, z], arrive: t0 - 0.3 } : {}) },
    { t0, clip: gait, to: [endX, z], arrive: t0 + (start[0] - endX) / v, fade: 0.4 },
  ] } };
});
actors.you = { motion: { start: { pos: [-4.3, 0.4], yaw: R }, segs: [{ t0: 0, clip: "idle_alert" }] } };
actors.lh = { motion: { start: { pos: [-3.8, -3.6], yaw: R }, segs: [{ t0: 0, clip: "idle_alert" }] } };

const cam = (t0, t1, pos0, look0, pos1 = pos0, look1 = look0, fov = 42) => ({ t0, t1, fov, pos0, pos1, look0, look1, ease: "smoothstep" });
const scene = {
  title: "H3 FX cluster-1 demo",
  duration: DURATION,
  capsuleRadius: 0.2,
  audio: {},
  fxWind: [0.4, 0.06],
  camera: {
    fov: 42,
    shots: [
      cam(0, 5.4, [-7.4, 2.7, 5.6], [3.6, 0.7, -1.4], [-7.0, 2.6, 5.2], [3.9, 0.7, -1.5]),
      // (side on: the thrower at the left edge, the pool and the dead it stops on the right)
      cam(5.4, 10.4, [-2.2, 2.5, 8.6], [0.6, 0.7, 1.0], [-1.9, 2.4, 8.2], [0.8, 0.7, 1.1], 46),
      // (high behind the thrower: the whole strip, the front running along it, the dead charging into it)
      cam(10.4, 15.0, [-7.2, 7.6, -10.6], [1.4, 0.0, 0.6], [-6.8, 7.3, -10.1], [1.4, 0.0, 0.7], 44),
      // (pulled back: the burnt-out strip, the charred dead, the pool behind)
      cam(15.0, DURATION, [-7.2, 3.4, 8.2], [1.6, 0.3, 0.6], [-6.8, 3.25, 7.8], [1.6, 0.3, 0.6], 44),
    ],
  },
  actors,
  contacts: [],
  shots: [],
  fx: [
    { kind: "smoke", at: [16, -11], t: 0, w: 1.6, dark: 0.12, rate: 2 },
    { kind: "grenade", by: "you", t: GRENADE.t, to: GRENADE.to, fuse: GRENADE.fuse, blast: { size: 1.0, zones: { r: 2.2, r2: 4.6, r3: 7.6 }, burn: { dur: 6 } } },
    { kind: "molotov", by: "you", t: MOLOTOV.t, to: MOLOTOV.to, spread: 1.7, dur: 9, fleeR: 2.4 },
    { kind: "fuel_sheet", poly: [[STRIP.x0, STRIP.z0], [STRIP.x1, STRIP.z0 + 0.3], [STRIP.x1 + 0.15, 0], [STRIP.x1, STRIP.z1], [STRIP.x0, STRIP.z1 - 0.2], [STRIP.x0 - 0.1, 0]],
      t: 0, spread: 0.1, ignite: { t: STRIP.ignite, from: STRIP.from, speed: STRIP.speed }, dur: 4.2, die: 1.5, h: 0.9 },
  ],
};

ensureDir(OUT);
const write = (name, data) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(data, null, 1) + "\n", "utf8");
write("world.json", world);
write("cast.json", cast);
write("scene.json", scene);
console.log(`[H3 FIRE TEST] wrote ${OUT} (${DURATION}s, ${Object.keys(cast.actors).length} actors, ${scene.fx.length} fx events)`);
