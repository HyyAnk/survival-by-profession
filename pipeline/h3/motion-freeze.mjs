// H3 demo: frozen (owner 2026-12-10, "đông cứng", docs/h3-death-kinds.md) — engine/freeze.js + motion-track.js `freeze`
// contacts + director.js (a frozen actor's clock):
//   z1  shambles on through the cold: frost creeps up from its feet, it slows and locks mid-step, stands a beat, topples
//       forward stiff and shatters into ice on the ground
//   z2  frozen where it stood, a statue (`fall` = the moment it is kicked): a man walks up and kicks it — it tips over and
//       shatters
//   m1  a man caught in it: frost, slows, locks, topples and lies there frozen (the living do not shatter)
//   z3  frozen mid-step, a statue — it thaws: the frost melts off from the head down, a puddle, and it shambles on
// node pipeline/h3/motion-freeze.mjs [--probe] → episodes/_h3_freeze_test (then build / snapshot as any H3 test)
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, ensureDir } from "../lib/common.mjs";

const ENGINE = path.join(ROOT, "channel", "h3", "engine");
const imp = (f) => import(pathToFileURL(path.join(ENGINE, f)).href);
const OUT = path.join(ROOT, "episodes", "_h3_freeze_test");
const DURATION = 22;
const RIG = "d";

const cast = { rig: RIG, actors: {
  z1: { zombie: true, height: 0.98, expr: "dead_snarl", shirt: "#725056", trousers: "#3a3530", shoes: "#4e3c2f" },
  z2: { zombie: true, height: 1.0, expr: "dead_snarl", coat: "#4d5257", trousers: "#2d3548", shoes: "#4e3c2f", hair: "messy_zombie", hairColor: "#282c26" },
  h1: { height: 1.02, coat: "#5a3a2a", trousers: "#2f3540", shoes: "#3a2e24", hair: "short_crop", hairColor: "#2a2420", expr: "grim" },
  m1: { height: 1.0, shirt: "#3d5a66", trousers: "#1c1e23", shoes: "#5d4737", expr: "worried" },
  z3: { zombie: true, height: 0.96, expr: "dead_snarl", shirt: "#55704a", trousers: "#3b3328", shoes: "#4e3c2f" },
} };
const actors = {
  z1: { motion: { start: { pos: [-3, 4], yaw: Math.PI }, segs: [{ t0: 0, clip: "z_shamble", to: [-3, -3], arrive: 12 }] } },
  z2: { motion: { start: { pos: [3, 1], yaw: Math.PI }, segs: [{ t0: 0, clip: "z_idle" }] } },
  h1: { motion: { start: { pos: [3, -3.5], yaw: 0 }, segs: [{ t0: 0, clip: "idle_alert" }, { t0: 6.6, pace: "walk", to: [3, 0.1] }, { t0: 9.7, clip: "kick_push", face: [3, 1], fade: 0.12 }, { t0: 10.6, clip: "idle_alert", fade: 0.3 }] } },
  m1: { motion: { start: { pos: [-1.5, 5], yaw: Math.PI * 0.9 }, segs: [{ t0: 0, clip: "idle_alert" }, { t0: 10.6, pace: "walk", to: [-0.6, 0] }] } },
  z3: { motion: { start: { pos: [9, 4.5], yaw: Math.PI }, segs: [{ t0: 0, clip: "z_shamble", to: [9, 2], arrive: 9 }, { t0: 18.5, clip: "z_shamble", to: [9, -3], arrive: 24 }] } },
};
const contacts = [
  { kind: "freeze", t: 1.0, actor: "z1" },
  { kind: "freeze", t: 6.2, actor: "z2", dur: 1.6, by: "h1" },
  { kind: "freeze", t: 0.6, actor: "z3", thaw: 18.0 },
  { kind: "freeze", t: 11.8, actor: "m1" },
];

const prefabs = [
  { type: "floor_plane", pos: [0, 0, 0], size: [40, 34], tex: "floorConcrete", repeat: [10, 9], color: "#c9d3dc" },
];
const world = {
  name: "H3 frozen demo",
  background: "#9fb2c6",
  fog: { color: "#b8c6d4", density: 0.03 },
  look: { mode: "cine", tone: "aces", exposure: 1.05, env: 0.35, ao: { radius: 0.35, intensity: 1 }, bloom: { strength: 0.3, radius: 0.5, threshold: 1.1 }, dof: null, vignette: 0.3 },
  textures: { floorConcrete: { file: "common/floor_concrete.jpg", repeatX: 1, repeatY: 1 } },
  lights: [
    { type: "hemisphere", sky: "#cfe0f0", ground: "#6a7480", intensity: 1.1 },
    { id: "sun", type: "directional", color: "#e8f0ff", intensity: 1.3, pos: [10, 12, -8], target: [0, 0.5, 1], castShadow: true, shadowSize: 4096, shadowRadius: 3, bounds: [-14, 14, 14, -14], far: 50 },
  ],
  fx: {},
  prefabs,
};
const cam = (t0, t1, pos0, look0, pos1 = pos0, look1 = look0, fov = 38) => ({ t0, t1, fov, pos0, pos1, look0, look1, ease: "smoothstep" });
const scene = {
  title: "H3 frozen test",
  duration: DURATION,
  capsuleRadius: 0.2,
  audio: {},
  fx: [],
  camera: { fov: 38, shots: [
    cam(0, 6.0, [0.4, 1.6, -0.4], [-3, 0.8, 2.6], [0.2, 1.5, -0.6], [-3, 0.4, 1.8], 40),
    cam(6.0, 11.6, [6.2, 1.6, -2.6], [3, 0.9, 0.6], [6.0, 1.5, -2.4], [3, 0.5, 1.0], 40),
    cam(11.6, 17, [2.6, 1.6, -2.2], [-0.8, 0.8, 2.2], [2.4, 1.5, -2.0], [-1.0, 0.4, 2.0], 40),
    cam(17, DURATION, [11.2, 1.5, -1.0], [8.6, 0.9, 3.0], [11.4, 1.4, -2.2], [8.8, 0.7, 1.2], 40),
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
console.log(`[H3 FREEZE] wrote ${OUT} (${DURATION}s, ${Object.keys(actors).length} actors)`);

if (process.argv.includes("--probe")) {
  await imp("clips/index.js");
  const { compileSceneTracks, rootAt } = await imp("motion-track.js");
  const { frozenT, freezeTimes } = await imp("freeze.js");
  const { dimsForRig } = await imp("motion-ik.js");
  const sc = JSON.parse(fs.readFileSync(path.join(OUT, "scene.json"), "utf8"));
  const tracks = compileSceneTracks(sc, Object.entries(cast.actors), (id, cfg) => dimsForRig(RIG, cfg));
  for (const id of Object.keys(actors)) {
    const tr = tracks.get(id), fz = tr.freeze;
    if (!fz) continue;
    const T = freezeTimes(fz), r = rootAt(tr, T.lock);
    if (fz.by) {
      // the kick: the striker's foot nearest the statue around the blow (it must touch)
      const { evalTrack, worldJoints } = await imp("motion-track.js");
      const zJ = worldJoints(tr, evalTrack(tr, fz.fall));
      let best = 9, bt = 0;
      for (let tt = fz.fall - 0.2; tt <= fz.fall + 0.1; tt += 1 / 30) {
        const J = worldJoints(tracks.get(fz.by), evalTrack(tracks.get(fz.by), tt));
        for (const k of ["anLP", "anRP"]) {
          const d = Math.min(...["pelvisP", "chestP", "hipLP", "hipRP", "knLP", "knRP"].filter((n) => zJ[n]).map((n) => J[k].distanceTo(zJ[n])));
          if (d < best) [best, bt] = [d, tt];
        }
      }
      console.log(`  ${id}: kicked by ${fz.by} at ${fz.fall.toFixed(2)} · foot nearest the body ${(best * 100).toFixed(0)} cm at ${bt.toFixed(2)}`);
    }
    console.log(`  ${id}: freeze ${JSON.stringify(fz)} · lock ${T.lock.toFixed(2)} fall ${T.fall.toFixed(2)} hit ${T.hit.toFixed(2)} · statue at [${r.x.toFixed(2)}, ${r.z.toFixed(2)}]`);
  }
}
