// H3 demo: drowning (owner 2026-12-10, "chết đuối", docs/h3-death-kinds.md) — clips/drown.js + engine/drown.js +
// motion-track.js `drown` contacts. A quay over deep water (level -0.35, 3 m deep):
//   m1  walks backwards-looking off the quay edge: a splash, he fights at the surface (face up, arms slapping), goes under,
//       and later comes up floating face down (`end: "float"`, the default for the living)
//   z1  chases a sound straight off the edge: thrashes, goes under and hangs in the murk under the surface, swaying —
//       not dead (only a head blow kills the dead)
//   m2  swimming out, spent: struggles where he is and goes under for good (`end: "sink"`)
// node pipeline/h3/motion-drown.mjs [--probe] → episodes/_h3_drown_test (then build / snapshot as any H3 test)
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, ensureDir } from "../lib/common.mjs";

const ENGINE = path.join(ROOT, "channel", "h3", "engine");
const imp = (f) => import(pathToFileURL(path.join(ENGINE, f)).href);
const OUT = path.join(ROOT, "episodes", "_h3_drown_test");
const DURATION = 19;
const RIG = "d";
const LEVEL = -0.35, EDGE = 0;

const cast = { rig: RIG, actors: {
  m1: { height: 1.0, shirt: "#6a5a44", trousers: "#2f3540", shoes: "#3a2e24", hair: "short_crop", hairColor: "#2a2420", expr: "worried" },
  z1: { zombie: true, height: 0.98, expr: "dead_snarl", shirt: "#725056", trousers: "#3a3530", shoes: "#4e3c2f" },
  m2: { height: 1.0, shirt: "#3d5a66", trousers: "#1c1e23", shoes: "#5d4737", expr: "grim" },
} };
const actors = {
  m1: { motion: { start: { pos: [-3, -2.2], yaw: 0 }, segs: [{ t0: 0.3, pace: "walk", to: [-3, 1.0], through: true }] } },
  z1: { motion: { start: { pos: [2.2, -6], yaw: 0 }, segs: [{ t0: 4.2, clip: "z_chase", to: [2.2, 1.4], arrive: 4.2 + 7.4 / 2.4, through: true }] } },
  m2: { motion: { start: { pos: [7.5, 2.5], yaw: 0.2, y: LEVEL }, segs: [{ t0: 0, pace: "swim", to: [9.8, 13.5], water: LEVEL, fade: 0.3 }] } },
};
const contacts = [
  { kind: "drown", t: "EDGE", actor: "m1", water: LEVEL },
  { kind: "drown", t: "EDGE", actor: "z1", water: LEVEL },
  { kind: "drown", t: 11.0, actor: "m2", end: "sink" },
];

const prefabs = [
  { type: "floor_plane", pos: [2, 0, -9], size: [40, 18], tex: "floorConcrete", repeat: [10, 5], color: "#646a74" },
  { type: "wall_box", pos: [2, LEVEL - 1.5, EDGE + 0.1], size: [40, 3.0 + 0.7, 0.2], color: "#5a5e62" },
  { type: "water", pos: [2, 0, EDGE + 7.2], size: [40, 14], level: LEVEL, depth: 3.0 },
];
const world = {
  name: "H3 drowning demo",
  background: "#6f7c98",
  fog: { color: "#8a91a3", density: 0.012 },
  look: { mode: "cine", tone: "aces", exposure: 1.1, env: 0.25, ao: { radius: 0.35, intensity: 1 }, bloom: { strength: 0.3, radius: 0.5, threshold: 1.1 }, dof: null, vignette: 0.3 },
  textures: { floorConcrete: { file: "common/floor_concrete.jpg", repeatX: 1, repeatY: 1 } },
  lights: [
    { type: "hemisphere", sky: "#a9b4cc", ground: "#4a443e", intensity: 1.0 },
    { id: "sun", type: "directional", color: "#ffd2a8", intensity: 1.6, pos: [12, 14, -10], target: [2, 0.5, 0], castShadow: true, shadowSize: 4096, shadowRadius: 3, bounds: [-16, 16, 16, -16], far: 60 },
  ],
  fx: {},
  prefabs,
};
const cam = (t0, t1, pos0, look0, pos1 = pos0, look1 = look0, fov = 38) => ({ t0, t1, fov, pos0, pos1, look0, look1, ease: "smoothstep" });
const scene = {
  title: "H3 drowning test",
  duration: DURATION,
  capsuleRadius: 0.2,
  audio: {},
  fx: [],
  camera: { fov: 38, shots: [
    cam(0, 4.4, [0.6, 1.9, -3.4], [-3, 0.2, 0.9], [0.4, 1.7, -3.0], [-3, -0.2, 1.2], 40),
    cam(4.4, 11.2, [5.6, 1.7, -2.6], [2.2, -0.2, 1.0], [5.0, 1.9, -1.8], [2.2, -0.9, 1.6], 38),
    cam(11.2, 16.4, "M2A", "M2L", "M2A", "M2L2", 38),
    cam(16.4, DURATION, [0.4, 2.4, -2.4], [-2.4, -0.4, 1.6], [0.2, 2.6, -2.2], [-2.6, -0.5, 1.6], 40),
  ] },
  actors,
  contacts,
  shots: [],
};

// (off the edge: when the root is 0.35 m past it)
{
  await imp("clips/index.js");
  const { compileSceneTracks, rootAt } = await imp("motion-track.js");
  const { dimsForRig } = await imp("motion-ik.js");
  const probe = { ...scene, contacts: contacts.filter((c) => c.t !== "EDGE") };
  const tracks = compileSceneTracks(probe, Object.entries(cast.actors), (id, cfg) => dimsForRig(RIG, cfg));
  for (const c of contacts.filter((x) => x.t === "EDGE")) {
    const tr = tracks.get(c.actor);
    let te = 4;
    for (let t = 0; t < DURATION; t += 0.01) if (rootAt(tr, t).z >= EDGE + 0.35) { te = t; break; }
    c.t = +te.toFixed(2);
  }
}

// (the swimmer's camera: on where he gives out)
{
  const { compileSceneTracks, rootAt } = await imp("motion-track.js");
  const { dimsForRig } = await imp("motion-ik.js");
  const tr = compileSceneTracks(scene, Object.entries(cast.actors), (id, cfg) => dimsForRig(RIG, cfg)).get("m2");
  const r = rootAt(tr, 11.0);
  for (const sh of scene.camera.shots) if (sh.pos0 === "M2A") {
    sh.pos0 = sh.pos1 = [r.x + 3.6, 1.4, r.z - 3.0];
    sh.look0 = [r.x, -0.3, r.z];
    sh.look1 = [r.x, -0.7, r.z];
  }
}

ensureDir(OUT);
const write = (name, data) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(data, null, 1) + "\n", "utf8");
write("world.json", world);
write("cast.json", cast);
write("scene.json", scene);
console.log(`[H3 DROWN] wrote ${OUT} (${DURATION}s, ${Object.keys(actors).length} actors, in at ${contacts.map((c) => `${c.actor} ${c.t}s`).join(", ")})`);

if (process.argv.includes("--probe")) {
  const { compileSceneTracks, evalTrack } = await imp("motion-track.js");
  const { dimsForRig } = await imp("motion-ik.js");
  const sc = JSON.parse(fs.readFileSync(path.join(OUT, "scene.json"), "utf8"));
  const tracks = compileSceneTracks(sc, Object.entries(cast.actors), (id, cfg) => dimsForRig(RIG, cfg));
  for (const id of Object.keys(actors)) {
    const tr = tracks.get(id);
    const ds = (tr.drowns || []).map((d) => `drown @${d.t} under ${d.t2.toFixed(2)} ${d.end} ${d.t3 != null ? d.t3.toFixed(2) : "-"}`).join(" ");
    const ys = [0.2, 0.6, 1.4, 3, 6].map((k) => { const tq = (tr.drowns?.[0]?.t ?? 0) + k; if (tq >= DURATION) return ""; const r = evalTrack(tr, tq); return `${tq.toFixed(1)} ${r.clip} y${r.root.y.toFixed(2)}`; }).filter(Boolean).join(" · ");
    console.log(`  ${id}: ${ds}\n      ${ys}`);
  }
}
