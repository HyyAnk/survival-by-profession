// H3 demo: caught in a machine (owner 2026-12-10, "bị máy cuốn", docs/h3-death-kinds.md) — engine/machine.js (the press
// line: rollers at the mouth, a belt out of the far end) + clips/machine.js + motion-track.js `caught` contacts:
//   z1  shambles at machine A and claws at the rollers: its hand is caught, it is dragged in in jerks, pulled through
//       head first and comes out on the belt pressed flat as paper, drops off the end
//   m1  a worker at machine B, feeding it: caught by the hand, dragged in and gone — the machine jams (stops, smokes,
//       the red lamp flashes)
//   z2  caught at machine C but torn loose: the arm stays in the rollers, it staggers back and comes on
// node pipeline/h3/motion-machine.mjs [--probe] → episodes/_h3_machine_test (then build / snapshot as any H3 test)
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, ensureDir } from "../lib/common.mjs";

const ENGINE = path.join(ROOT, "channel", "h3", "engine");
const imp = (f) => import(pathToFileURL(path.join(ENGINE, f)).href);
const OUT = path.join(ROOT, "episodes", "_h3_machine_test");
const DURATION = 16;
const RIG = "d";

const cast = { rig: RIG, actors: {
  z1: { zombie: true, height: 0.98, expr: "dead_snarl", shirt: "#8f8676", trousers: "#2d3548", shoes: "#4e3c2f" },
  m1: { height: 1.0, shirt: "#c46a2c", trousers: "#2f3a4a", shoes: "#3a2e24", hair: "short_crop", hairColor: "#2a2420", expr: "calm" },
  z2: { zombie: true, height: 1.0, expr: "dead_snarl", coat: "#4d5257", trousers: "#3a3530", shoes: "#4e3c2f", hair: "messy_zombie", hairColor: "#282c26" },
} };
const machines = [
  { id: "A", type: "rollers", pos: [-4, 0], yaw: 0 },
  { id: "B", type: "rollers", pos: [0.5, 0], yaw: 0, color: "#6a6250" },
  { id: "C", type: "rollers", pos: [5, 0], yaw: 0 },
];
const actors = {
  z1: { motion: { start: { pos: [-4, -4.2], yaw: 0 }, segs: [{ t0: 0, clip: "z_shamble", to: [-4, -1.2], arrive: 1.8, through: true }] } },
  m1: { motion: { start: { pos: [0.55, -1.15], yaw: 0 }, segs: [{ t0: 0, clip: "idle_alert" }] } },
  z2: { motion: { start: { pos: [5, -4.4], yaw: 0 }, segs: [{ t0: 8.6, clip: "z_shamble", to: [5, -1.2], arrive: 11.8, through: true }] } },
};
const contacts = [
  { kind: "caught", t: 1.8, actor: "z1", machine: "A" },
  { kind: "caught", t: 8.0, actor: "m1", machine: "B" },
  { kind: "caught", t: 11.8, actor: "z2", machine: "C", free: true, then: [{ dt: 0.1, clip: "z_shamble", to: [6.2, -4.5], arrive: 15.8 }] },
];

const prefabs = [
  { type: "floor_plane", pos: [1, 0, 0], size: [40, 34], tex: "floorConcrete", repeat: [10, 9], color: "#6a6e72" },
  { type: "wall_box", pos: [1, 2.5, 6.5], size: [26, 5, 0.3], color: "#5d6266" },
];
const world = {
  name: "H3 machine demo",
  background: "#2a2d33",
  fog: { color: "#3a3e45", density: 0.02 },
  look: { mode: "cine", tone: "aces", exposure: 1.15, env: 0.3, ao: { radius: 0.35, intensity: 1 }, bloom: { strength: 0.35, radius: 0.5, threshold: 1.0 }, dof: null, vignette: 0.3 },
  textures: { floorConcrete: { file: "common/floor_concrete.jpg", repeatX: 1, repeatY: 1 } },
  lights: [
    { type: "hemisphere", sky: "#b9c2d0", ground: "#4a443e", intensity: 1.1 },
    { id: "sun", type: "directional", color: "#ffe6c8", intensity: 1.5, pos: [8, 12, -10], target: [1, 0.5, 1], castShadow: true, shadowSize: 4096, shadowRadius: 3, bounds: [-14, 14, 14, -14], far: 50 },
  ],
  fx: {},
  prefabs,
};
const cam = (t0, t1, pos0, look0, pos1 = pos0, look1 = look0, fov = 38) => ({ t0, t1, fov, pos0, pos1, look0, look1, ease: "smoothstep" });
const scene = {
  title: "H3 machine test",
  duration: DURATION,
  capsuleRadius: 0.2,
  audio: {},
  fx: [],
  machines,
  camera: { fov: 38, shots: [
    cam(0, 4.3, [-1.2, 2.2, -3.0], [-4, 0.8, -0.4], [-1.0, 2.3, -2.6], [-4, 0.8, 0.0], 40),
    cam(4.3, 7.7, [-0.6, 2.5, 5.8], [-4, 0.6, 3.0], [-0.8, 2.4, 6.0], [-4, 0.4, 3.6], 40),
    cam(7.7, 11.4, [3.0, 1.9, -2.8], [0.5, 0.9, 0.2], [2.8, 2.0, -2.4], [0.5, 1.0, 0.4], 38),
    cam(11.4, DURATION, [7.8, 1.8, -3.6], [5, 0.8, -0.9], [8.0, 1.8, -4.4], [5.4, 0.8, -2.4], 40),
  ] },
  actors,
  contacts,
  shots: [],
};

ensureDir(OUT);
const write = (name, data) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(data, null, 1) + "\n", "utf8");
write("world.json", world);
write("cast.json", cast);
write("scene.json", scene);
console.log(`[H3 MACHINE] wrote ${OUT} (${DURATION}s, ${Object.keys(actors).length} actors, ${machines.length} machines)`);

if (process.argv.includes("--probe")) {
  await imp("clips/index.js");
  const { compileSceneTracks, evalTrack } = await imp("motion-track.js");
  const { dimsForRig } = await imp("motion-ik.js");
  const sc = JSON.parse(fs.readFileSync(path.join(OUT, "scene.json"), "utf8"));
  const tracks = compileSceneTracks(sc, Object.entries(cast.actors), (id, cfg) => dimsForRig(RIG, cfg));
  for (const id of Object.keys(actors)) {
    const tr = tracks.get(id);
    const cs = (tr.caught || []).map((c) => JSON.stringify(c)).join(" ");
    const row = [];
    for (let t = 1; t < DURATION; t += 1) { const r = evalTrack(tr, t); row.push(`${t}:${r.clip}[${r.root.x.toFixed(1)},${(r.root.y || 0).toFixed(2)},${r.root.z.toFixed(1)}]`); }
    console.log(`  ${id}: ${cs}\n      ${row.join(" ")}`);
  }
}
