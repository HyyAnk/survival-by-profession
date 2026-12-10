// Writes the H3 wave-5 test stage `episodes/_h3_wave5_moving/`: getting around (clips/moving.js + engine/motion-terrain.js).
// Ten lanes side by side, each one move against its prop:
//   A run -> jump across a ditch      B jog -> vault a low wall      C jump down from a ledge     D jump up onto a box
//   E ladder on -> climb -> off onto a roof    F climb a fence     G a flight of stairs up, the landing, a flight down
//   H crawl on hands and knees / on the belly   I balance along a beam   J wade into water -> swim
//   node pipeline/h3/motion-wave5-moving.mjs     then  node pipeline/h3/motion-check.mjs episodes/_h3_wave5_moving
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, ensureDir } from "../lib/common.mjs";

const ENGINE = path.join(ROOT, "channel", "h3", "engine");
const imp = (f) => import(pathToFileURL(path.join(ENGINE, f)).href);
const { getClip } = await imp("clips/index.js");
const { MOVING_PROPS: MP } = await imp("clips/moving.js");
const { dimsForRig } = await imp("motion-ik.js");
const { paceMps } = await imp("pace.js");

const OUT = path.join(ROOT, "episodes", "_h3_wave5_moving");
const DURATION = 16;
const RIG = "d";
const LANE = 3.2;
const X = (i) => i * LANE;

const looks = [
  { hoodie: "#3a3e47", trousers: "#1c1e23", shoes: "#5d4737", cap: "#1d1f25" },
  { coat: "#4a4038", trousers: "#1c1e23", shoes: "#3b2f27", hair: "crop", hairColor: "#2a2422" },
  { shirt: "#5f6b52", trousers: "#2d3548", shoes: "#4e3c2f", hair: "crop", hairColor: "#3a2a20" },
];
const ids = ["jA", "vB", "dC", "uD", "lE", "fF", "sG", "cH", "bH", "wI", "sJ"];
const cast = { rig: RIG, actors: Object.fromEntries(ids.map((id, i) => [id, { height: 1, expr: "focused", ...looks[i % 3] }])) };
const D = dimsForRig(RIG, { height: 1 });
const S = D.scale;
const ws = D.k * D.scale;
const speedOf = (clip) => (getClip(clip).stride / getClip(clip).dur) * ws;

const box = (x, y0, y1, z0, z1, w, color, extra = {}) => ({ type: "wall_box", pos: [x, (y0 + y1) / 2, (z0 + z1) / 2], size: [w, y1 - y0, z1 - z0], color, cast: true, ...extra });
const prefabs = [{ type: "floor_plane", pos: [16, 0, 4], size: [90, 50], tex: "floorConcrete", repeat: [22, 12], color: "#5c6470" }];
const actors = {};
const R0 = 0; // every lane walks toward +z

// --- A: run, leap a ditch (dark strip 1.3 m wide), stop, walk on
{
  const x = X(0);
  prefabs.push(box(x, 0, 0.012, 5.75, 7.0, 2.2, "#141416"));
  const run = speedOf("run");
  const arrive = 0.3 + 5.2 / run + 0.25;
  actors.jA = { motion: { start: { pos: [x, 0], yaw: R0 }, segs: [
    { t0: 0, clip: "idle_alert" }, { t0: 0.3, clip: "run", to: [x, 5.2], arrive, through: true, fade: 0.3 },
    { t0: arrive, clip: "jump_across", fade: 0.12 }, { t0: arrive + 1.0, clip: "idle_alert", fade: 0.3 },
    { t0: arrive + 2.2, pace: "walk", to: [x, 12], fade: 0.4 },
  ] } };
}
// --- B: jog, vault a low wall (0.9 x size), walk on
{
  const x = X(1);
  const t1 = 0.3 + 2.0 / speedOf("jog") + 0.35;
  const wz = 2.0 + MP.vault.z * S;
  prefabs.push(box(x, 0, MP.vault.top * S, wz, wz + MP.vault.depth, 2.4, "#7a6f62"));
  actors.vB = { motion: { start: { pos: [x, 0], yaw: R0 }, segs: [
    { t0: 0, clip: "idle_alert" }, { t0: 0.3, clip: "jog", to: [x, 2.0], arrive: t1, through: true, fade: 0.3 },
    { t0: t1, clip: "vault", fade: 0.14 }, { t0: t1 + 1.1, pace: "walk", to: [x, 8], fade: 0.3 },
  ] } };
}
// --- C: a ledge 1.0 m high, step off it, walk on
{
  const x = X(2);
  prefabs.push(box(x, 0, 1.0, -1.2, 0.3, 1.6, "#6b6f78"));
  actors.dC = { motion: { start: { pos: [x, 0.05], yaw: R0, y: 1.0 }, segs: [
    { t0: 0, clip: "idle_alert" }, { t0: 1.0, clip: "jump_down", toY: 0, fade: 0.2 }, { t0: 2.3, clip: "idle_alert", fade: 0.3 },
    { t0: 3.4, pace: "walk", to: [x, 6], fade: 0.4 },
  ] } };
}
// --- D: jump up onto a box 0.7 m high, stand on it
{
  const x = X(3);
  const front = MP.jumpUp.front * S;
  prefabs.push(box(x, 0, 0.7, front, front + 1.2, 1.4, "#7d6a55"));
  actors.uD = { motion: { start: { pos: [x, 0], yaw: R0 }, segs: [
    { t0: 0, clip: "idle_alert" }, { t0: 1.0, clip: "jump_up", toY: 0.7, fade: 0.2 }, { t0: 2.2, clip: "idle_alert", fade: 0.3 },
  ] } };
}
// --- E: a ladder up a wall onto a flat roof (two climb cycles: the roof is 9 rungs up)
{
  const x = X(4);
  const gap = MP.ladder.gap * S, pz = MP.ladder.onZ * S, cycles = 2;
  const top = (2 * cycles + MP.ladder.offRungs) * gap;
  prefabs.push(box(x, 0, top, pz + 0.06, pz + 2.6, 3.0, "#665e57"));
  for (const sx of [-0.27, 0.27]) prefabs.push(box(x + sx, 0, top + 0.02, pz - 0.03, pz + 0.03, 0.05, "#b08b3c"));
  for (let n = 1; n <= 2 * cycles + MP.ladder.offRungs; n++) prefabs.push(box(x, n * gap - 0.035, n * gap, pz - 0.02, pz + 0.02, 0.54, "#c9a24a"));
  const dur = getClip("climb_ladder").dur;
  actors.lE = { motion: { start: { pos: [x, 0], yaw: R0 }, segs: [
    { t0: 0, clip: "idle_alert" }, { t0: 0.6, clip: "ladder_on", fade: 0.25, ladder: { top, gap } },
    { t0: 1.9, clip: "climb_ladder", fade: 0.12 }, { t0: 1.9 + cycles * dur, clip: "ladder_off", toY: top, fade: 0.12 },
    { t0: 1.9 + cycles * dur + 2.6, clip: "idle_alert", fade: 0.3 },
  ] } };
}
// --- F: a chain-link fence 1.8 x size: up, astride the top rail, down the far side
{
  const x = X(5);
  const fz = MP.fence.z * S, top = MP.fence.top * S;
  prefabs.push(box(x, 0, top, fz - 0.015, fz + 0.015, 3.0, "#8a9096"));
  prefabs.push(box(x, top - 0.03, top + 0.03, fz - 0.03, fz + 0.03, 3.04, "#5a6068"));
  actors.fF = { motion: { start: { pos: [x, 0], yaw: R0 }, segs: [
    { t0: 0, clip: "idle_alert" }, { t0: 0.6, clip: "climb_fence", fade: 0.25 }, { t0: 4.0, clip: "idle_alert", fade: 0.3 },
    { t0: 5.0, pace: "walk", to: [x, 6], fade: 0.4 },
  ] } };
}
// --- G: eight steps up (0.17 x 0.28), a landing, eight steps down
{
  const x = X(6);
  const rise = 0.17, run = 0.28, steps = 8, z0 = 1.0;
  const L = (steps - 1) * run, H = steps * rise, zl = z0 + L, zd = zl + 1.3;
  for (let k = 0; k < steps - 1; k++) prefabs.push(box(x, 0, (k + 1) * rise, z0 + k * run, z0 + (k + 1) * run, 1.2, "#8b8f96"));
  prefabs.push(box(x, 0, H, zl, zd, 1.2, "#8b8f96"));
  for (let k = 0; k < steps - 1; k++) prefabs.push(box(x, 0, H - (k + 1) * rise, zd + k * run, zd + (k + 1) * run, 1.2, "#8b8f96"));
  const up = paceMps("stairs_up", D), down = paceMps("stairs_down", D), walk = paceMps("walk", D);
  // (the walk runs right up to the first riser / the top edge: the stair clip starts on the stairs, never on the flat)
  // (the stop: any distance out onto the floor — the engine plans the last step of the flight onto idle's stance, motion-terrain.js `planStop`)
  const out = 0.8;
  const e = 0.15, t1 = 0.3 + (z0 - e) / walk, t2 = t1 + (zl + 0.45 - (z0 - e)) / up, t3 = t2 + (zd - e - (zl + 0.45)) / walk, t4 = t3 + (zd + L + out - (zd - e)) / down;
  actors.sG = { motion: { start: { pos: [x, 0], yaw: R0 }, segs: [
    { t0: 0, clip: "idle_alert" }, { t0: 0.3, clip: "walk", to: [x, z0 - e], arrive: t1, through: true, fade: 0.3 },
    { t0: t1, clip: "stairs_up", to: [x, zl + 0.45], arrive: t2, through: true, stairs: { from: [x, z0], rise, run, steps }, fade: 0.3 },
    { t0: t2, clip: "walk", to: [x, zd - e], arrive: t3, through: true, fade: 0.3 },
    { t0: t3, clip: "stairs_down", to: [x, zd + L + out], arrive: t4, stairs: { from: [x, zd], rise: -rise, run, steps }, fade: 0.3 },
    { t0: t4, clip: "idle_alert", fade: 0.4 },
  ] } };
}
// --- H: crawling (already down): hands and knees; on the belly
{
  actors.cH = { motion: { start: { pos: [X(7) - 0.7, 0], yaw: R0 }, segs: [{ t0: 0, pace: "crawl", to: [X(7) - 0.7, 4.5], fade: 0 }] } };
  actors.bH = { motion: { start: { pos: [X(7) + 0.7, 0], yaw: R0 }, segs: [{ t0: 0, pace: "crawl_belly", to: [X(7) + 0.7, 3.0], fade: 0 }] } };
}
// --- I: balance along a beam 0.5 high, 0.12 wide
{
  const x = X(8);
  prefabs.push(box(x, 0, 0.5, -0.8, 5.5, 0.12, "#8a6a48"));
  actors.wI = { motion: { start: { pos: [x, 0], yaw: R0, y: 0.5 }, segs: [{ t0: 0, clip: "idle_alert" }, { t0: 0.6, pace: "balance", to: [x, 4.2], fade: 0.5 }, { t0: 15, clip: "idle_alert", fade: 0.5 }] } };
}
// --- J: wade into a pool (water to the thigh), then swim (the water line 0.55)
{
  const x = X(9), wl = 0.55;
  prefabs.push(box(x, 0, wl, 1.0, 12, 2.6, "#2c5a73"));
  const wade = paceMps("wade", D);
  const t1 = 0.3 + 3.0 / wade + 0.5;
  actors.sJ = { motion: { start: { pos: [x, 0], yaw: R0 }, segs: [
    { t0: 0, clip: "idle_alert" }, { t0: 0.3, pace: "wade", to: [x, 3.0], fade: 0.4 },
    { t0: t1, pace: "swim", to: [x, 9.0], water: wl, fade: 0.8 },
  ] } };
}

const world = {
  name: "H3 wave 5: getting around",
  background: "#0b1018",
  fog: { color: "#0d141f", density: 0.012 },
  look: { mode: "cine", tone: "aces", exposure: 1.1, env: 0.2, ao: { radius: 0.35, intensity: 1 }, bloom: { strength: 0.2, radius: 0.5, threshold: 1.2 }, dof: null, vignette: 0.3 },
  textures: { floorConcrete: { file: "common/floor_concrete.jpg", repeatX: 1, repeatY: 1 } },
  lights: [
    { type: "hemisphere", sky: "#8aa0c8", ground: "#20242e", intensity: 0.8 },
    { id: "key", type: "directional", color: "#ffeedd", intensity: 2.0, pos: [26, 14, 16], target: [15, 0.8, 3], castShadow: true, shadowSize: 4096, shadowRadius: 3, bounds: [-30, 30, 20, -20], far: 70 },
  ],
  fx: {},
  prefabs,
};
const cam = (t0, t1, pos0, look0, pos1 = pos0, look1 = look0, fov = 38) => ({ t0, t1, fov, pos0, pos1, look0, look1, ease: "smoothstep" });
const scene = {
  title: "H3 wave 5 moving test",
  duration: DURATION,
  capsuleRadius: 0.2,
  audio: {},
  camera: { fov: 38, shots: [
    cam(0, 5.5, [-6, 4.5, 12], [5, 1, 3], [-5, 4.2, 11], [6, 1, 3.5]),
    cam(5.5, 11, [7, 4.8, 13], [16, 1.3, 3], [8, 4.6, 12.4], [17, 1.3, 3.5]),
    cam(11, DURATION, [24, 4.2, 13], [26, 0.8, 4], [25, 4, 12.5], [27, 0.8, 5]),
  ] },
  actors,
  contacts: [],
  shots: [],
};

ensureDir(OUT);
const write = (name, data) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(data, null, 1) + "\n", "utf8");
write("world.json", world);
write("cast.json", cast);
write("scene.json", scene);
console.log(`[H3 WAVE5 MOVING] wrote ${OUT} (${DURATION}s, ${ids.length} actors, ${prefabs.length} prefabs)`);
