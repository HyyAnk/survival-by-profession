// H3 demo: electrocuted (owner 2026-12-10, "điện giật", docs/h3-death-kinds.md) — clips/shock.js + engine/shock.js (arcs) +
// fx-scene.js (sparks, flash, scorch, smoke) + motion-track.js `shock` contacts:
//   z1  walks into a live cable hanging off a pole (high): locks, jerks, drops dead, scorched and smoking
//   z2  grabs an electric fence (low): jerks, thrown back off it, gets up again
//   h1  a man leans on the same fence (low): jerks, falls, gets up
//   z3  steps onto a live rail (high, the current in at the feet): dead
// node pipeline/h3/motion-shock.mjs [--probe] → episodes/_h3_shock_test (then build / snapshot as any H3 test)
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, ensureDir } from "../lib/common.mjs";

const ENGINE = path.join(ROOT, "channel", "h3", "engine");
const imp = (f) => import(pathToFileURL(path.join(ENGINE, f)).href);
const OUT = path.join(ROOT, "episodes", "_h3_shock_test");
const DURATION = 15;
const RIG = "d";
const CABLE = [-3, 3]; // the end of the cable hangs here (x, z), down to 1.1 m
const FENCE_Z = 3;
const RAIL_Z = -3;

const zlook = (i) => ({ zombie: true, height: 0.96 + (i % 3) * 0.02, expr: "dead_snarl", trousers: ["#2d3548", "#2f3238", "#3a3530"][i % 3], shoes: "#4e3c2f",
  ...[{ shirt: "#8f8676" }, { coat: "#4d5257", hair: "messy_zombie", hairColor: "#282c26" }, { shirt: "#725056" }, { shirt: "#5f6b52" }][i % 4] });
const cast = { rig: RIG, actors: {
  z1: zlook(0), z2: zlook(1), z3: zlook(2),
  h1: { height: 1, shirt: "#3f5a7a", trousers: "#2f3540", shoes: "#3a2e24", hair: "short_crop", hairColor: "#2a2420" },
} };
const face = (from, to) => Math.atan2(to[0] - from[0], to[1] - from[1]);
const walk = (clip, from, to, arrive, t0 = 0) => ({ motion: { start: { pos: from, yaw: face(from, to) }, segs: [...(t0 ? [{ t0: 0, clip: clip === "walk" ? "idle_alert" : "z_idle" }] : []), { t0, clip: clip === "walk" ? "walk" : "z_shamble", to, arrive, fade: 0.3 }] } });
const actors = {
  z1: walk("z", [CABLE[0] + 0.1, -1.2], [CABLE[0] + 0.05, CABLE[1] - 0.3], 2.4),
  z2: walk("z", [2.4, -0.5], [2.4, FENCE_Z - 0.35], 5.2, 2.0),
  h1: walk("walk", [5.0, 0.2], [5.0, FENCE_Z - 0.4], 8.0, 5.6),
  z3: walk("z", [-5.5, -6.2], [-5.5, RAIL_Z], 11.2, 7.0),
};
const contacts = [
  { kind: "shock", t: 2.35, actor: "z1", volt: "high", at: [CABLE[0], 1.15, CABLE[1]] },
  { kind: "shock", t: 5.2, actor: "z2", volt: "low", at: [2.4, 1.05, FENCE_Z] },
  { kind: "shock", t: 8.0, actor: "h1", volt: "low", at: [5.0, 1.05, FENCE_Z] },
  { kind: "shock", t: 11.2, actor: "z3", volt: "high", at: [-5.5, 0.12, RAIL_Z] },
];

const box = (x, y0, y1, z0, z1, w, color, cast = true) => ({ type: "wall_box", pos: [x, (y0 + y1) / 2, (z0 + z1) / 2], size: [w, y1 - y0, z1 - z0], color, cast });
const prefabs = [
  { type: "floor_plane", pos: [0, 0, 0], size: [40, 34], tex: "floorConcrete", repeat: [10, 9], color: "#5c6168" },
  // the pole, its crossarm, the cable hanging off the end of it
  box(CABLE[0] - 1.4, 0, 5.2, CABLE[1] + 0.4, CABLE[1] + 0.68, 0.28, "#5a4636"),
  box(CABLE[0] - 0.6, 4.6, 4.72, CABLE[1] + 0.46, CABLE[1] + 0.62, 1.9, "#4a3a2c"),
  box(CABLE[0], 1.12, 4.62, CABLE[1] - 0.02, CABLE[1] + 0.02, 0.04, "#1c1c1e"),
  // the rail: two rails and the live third rail on its insulators
  box(-5.5, 0, 0.1, RAIL_Z - 0.75, RAIL_Z - 0.68, 16, "#6a6a6e"), box(-5.5, 0, 0.1, RAIL_Z + 0.68, RAIL_Z + 0.75, 16, "#6a6a6e"),
  box(-5.5, 0, 0.12, RAIL_Z - 0.06, RAIL_Z + 0.06, 16, "#b8a24a"),
];
// the fence: posts and three wires
for (let x = 1; x <= 6.01; x += 1.25) prefabs.push(box(x, 0, 1.45, FENCE_Z - 0.04, FENCE_Z + 0.04, 0.08, "#7a7a80"));
for (const y of [0.55, 0.95, 1.3]) prefabs.push(box(3.5, y - 0.012, y + 0.012, FENCE_Z - 0.012, FENCE_Z + 0.012, 5, "#a8a8b0", false));

const world = {
  name: "H3 electrocuted demo",
  background: "#2a3042",
  fog: { color: "#363c4c", density: 0.02 },
  look: { mode: "cine", tone: "aces", exposure: 1.0, env: 0.2, ao: { radius: 0.35, intensity: 1 }, bloom: { strength: 0.55, radius: 0.5, threshold: 0.95 }, dof: null, vignette: 0.35 },
  textures: { floorConcrete: { file: "common/floor_concrete.jpg", repeatX: 1, repeatY: 1 } },
  lights: [
    { type: "hemisphere", sky: "#7f8cab", ground: "#3a3632", intensity: 0.8 },
    { id: "sun", type: "directional", color: "#c8d4ff", intensity: 1.0, pos: [10, 14, -10], target: [0, 0.5, 0], castShadow: true, shadowSize: 4096, shadowRadius: 3, bounds: [-16, 16, 16, -16], far: 60 },
  ],
  fx: {},
  prefabs,
};
const cam = (t0, t1, pos0, look0, pos1 = pos0, look1 = look0, fov = 38) => ({ t0, t1, fov, pos0, pos1, look0, look1, ease: "smoothstep" });
const scene = {
  title: "H3 electrocuted test",
  duration: DURATION,
  capsuleRadius: 0.2,
  audio: {},
  fx: [],
  camera: { fov: 38, shots: [
    // A: the pole, the cable, z1 walking into it
    cam(0, 4.6, [1.6, 1.9, -2.2], [CABLE[0], 1.3, CABLE[1] - 0.5], [1.3, 1.7, -1.6], [CABLE[0], 0.8, CABLE[1] - 0.4], 40),
    // B + C: the fence, z2 then the man
    cam(4.6, 10.0, [3.8, 1.8, -2.6], [3.6, 1.0, FENCE_Z - 0.4], [3.6, 1.7, -2.3], [3.8, 0.8, FENCE_Z - 0.6], 44),
    // D: the rail
    cam(10.0, DURATION, [-1.6, 1.8, -6.4], [-5.5, 0.9, RAIL_Z], [-1.8, 1.6, -6.0], [-5.5, 0.4, RAIL_Z + 0.2], 40),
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
console.log(`[H3 SHOCK] wrote ${OUT} (${DURATION}s, ${Object.keys(actors).length} actors)`);

if (process.argv.includes("--probe")) {
  await imp("clips/index.js");
  const { compileSceneTracks, evalTrack } = await imp("motion-track.js");
  const { dimsForRig } = await imp("motion-ik.js");
  const sc = JSON.parse(fs.readFileSync(path.join(OUT, "scene.json"), "utf8"));
  const tracks = compileSceneTracks(sc, Object.entries(cast.actors), (id, cfg) => dimsForRig(RIG, cfg));
  for (const id of Object.keys(actors)) {
    const tr = tracks.get(id);
    const sh = (tr.shocks || []).map((e) => `${e.high ? "high" : "low"} @${e.t.toFixed(2)}+${e.dur}${e.kill ? " kill" : ""}`).join(" ");
    const clipsAt = [0.5, 1.2, 2.5, 4].map((d) => evalTrack(tr, Math.min(DURATION - 0.05, (tr.shocks?.[0]?.t ?? 0) + d)).clip).join(" → ");
    const end = evalTrack(tr, DURATION - 0.05);
    console.log(`  ${id}: ${sh || "-"} · ${clipsAt} · end at [${end.root.x.toFixed(2)}, ${end.root.z.toFixed(2)}]`);
  }
}
