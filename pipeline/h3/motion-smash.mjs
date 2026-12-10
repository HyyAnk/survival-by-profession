// H3 demo: head smashed (owner 2026-12-10, "đập nát đầu", docs/h3-death-kinds.md) — engine/headsmash.js + clips/smash.js
// (`stomp_head`) + motion-track.js (attacks with a sledgehammer / a stomp / `smash: true`, and `smash` contacts):
//   z1  a sledgehammer from above (bat_overhead, cast melee "sledge"): the head squashed down onto its neck, dead
//   z2  lies on the ground: a stomp (stomp_head) flattens its head onto the ground
//   z3  a bat from the side with `smash: true`: the head squashed sideways
//   z4  a brick dropped on it from a roof (`smash` contact, down): flat head, dead
// node pipeline/h3/motion-smash.mjs [--probe] → episodes/_h3_smash_test (then build / snapshot as any H3 test)
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, ensureDir } from "../lib/common.mjs";

const ENGINE = path.join(ROOT, "channel", "h3", "engine");
const imp = (f) => import(pathToFileURL(path.join(ENGINE, f)).href);
const OUT = path.join(ROOT, "episodes", "_h3_smash_test");
const DURATION = 13;
const RIG = "d";

const zlook = (i) => ({ zombie: true, height: 0.96 + (i % 3) * 0.02, expr: "dead_snarl", trousers: ["#2d3548", "#2f3238", "#3a3530"][i % 3], shoes: "#4e3c2f",
  ...[{ shirt: "#8f8676" }, { coat: "#4d5257", hair: "messy_zombie", hairColor: "#282c26" }, { shirt: "#725056" }, { shirt: "#5f6b52" }][i % 4] });
const cast = { rig: RIG, actors: {
  h1: { height: 1.02, shirt: "#5a4a3a", trousers: "#2f3540", shoes: "#3a2e24", hair: "short_crop", hairColor: "#2a2420", melee: "sledge", expr: "grim" },
  h2: { height: 1.0, shirt: "#3f5a7a", trousers: "#262a30", shoes: "#2e2620", hair: "crop", hairColor: "#3a2a20", expr: "grim" },
  h3: { height: 1.0, hoodie: "#4a3a52", trousers: "#1c1e23", shoes: "#5d4737", melee: "bat", expr: "grim" },
  z1: zlook(0), z2: zlook(1), z3: zlook(2), z4: zlook(3),
} };
const face = (from, to) => Math.atan2(to[0] - from[0], to[1] - from[1]);
const stand = (p, to, clip) => ({ motion: { start: { pos: p, yaw: face(p, to) }, segs: [{ t0: 0, clip }] } });
const actors = {
  // A: the sledgehammer — z1 shambles at him
  h1: stand([-4, -1.2], [-4, 1], "melee_ready"),
  z1: { motion: { start: { pos: [-4, 2.4], yaw: Math.PI }, segs: [{ t0: 0, clip: "z_shamble", to: [-4, 0.2], arrive: 2.6, through: true }] } },
  // B: the stomp — z2 crawls at his feet
  h2: stand([0.2, -1.0], [0.2, 1], "idle_alert"),
  z2: { motion: { start: { pos: [0.2, 1.4], yaw: Math.PI }, segs: [{ t0: 0, clip: "z_crawl", to: [0.2, 0.35], arrive: 4.6 }] } },
  // C: the bat from the side
  h3: stand([4, -1.2], [4, 1], "melee_ready"),
  z3: { motion: { start: { pos: [4, 2.4], yaw: Math.PI }, segs: [{ t0: 0, clip: "z_idle" }, { t0: 5.4, clip: "z_shamble", to: [4, 0.2], arrive: 7.8, through: true, fade: 0.3 }] } },
  // D: under the roof edge, a brick comes down on it
  z4: { motion: { start: { pos: [8.2, 1.2], yaw: Math.PI * 0.85 }, segs: [{ t0: 0, clip: "z_idle" }] } },
};
const contacts = [
  { kind: "attack", t: 2.6, by: "h1", on: "z1", move: "bat_overhead", point: "head", result: "kill" },
  { kind: "attack", t: 5.0, by: "h2", on: "z2", move: "stomp_head", point: "head", result: "kill" },
  { kind: "attack", t: 7.8, by: "h3", on: "z3", move: "bat_side", point: "head", result: "kill", smash: true },
  { kind: "smash", t: 10.6, actor: "z4", drop: "brick", dropH: 2.4 },
];

const box = (x, y0, y1, z0, z1, w, color) => ({ type: "wall_box", pos: [x, (y0 + y1) / 2, (z0 + z1) / 2], size: [w, y1 - y0, z1 - z0], color, cast: true });
const prefabs = [
  { type: "floor_plane", pos: [2, 0, 0], size: [40, 34], tex: "floorConcrete", repeat: [10, 9], color: "#646a74" },
  // D: a wall and the roof edge above z4
  box(8.2, 0, 4.2, 2.0, 2.4, 3, "#7a6e62"),
  box(8.2, 4.2, 4.4, 1.3, 2.4, 3.2, "#5a4e44"),
];
const world = {
  name: "H3 head smash demo",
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
  title: "H3 head smash test",
  duration: DURATION,
  capsuleRadius: 0.2,
  audio: {},
  fx: [],
  camera: { fov: 38, shots: [
    cam(0, 3.8, [-1.2, 1.6, -3.4], [-4, 1.1, 1.0], [-1.4, 1.5, -3.0], [-4, 0.6, 1.0], 38),
    cam(3.8, 6.4, [2.8, 1.5, -2.2], [0.2, 0.5, 0.6], [2.6, 1.4, -2.0], [0.2, 0.3, 0.6], 38),
    cam(6.4, 9.6, [6.8, 1.6, -2.6], [4, 1.1, 0.8], [6.6, 1.5, -2.3], [4, 0.6, 0.8], 38),
    cam(9.6, DURATION, [8.6, 1.7, -1.6], [8.1, 1.5, 1.2], [8.6, 1.7, -1.6], [8.1, 1.2, 1.2], 30),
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
console.log(`[H3 SMASH] wrote ${OUT} (${DURATION}s, ${Object.keys(actors).length} actors)`);

if (process.argv.includes("--probe")) {
  await imp("clips/index.js");
  const { compileSceneTracks, evalTrack } = await imp("motion-track.js");
  const { dimsForRig } = await imp("motion-ik.js");
  const sc = JSON.parse(fs.readFileSync(path.join(OUT, "scene.json"), "utf8"));
  const tracks = compileSceneTracks(sc, Object.entries(cast.actors), (id, cfg) => dimsForRig(RIG, cfg));
  for (const id of Object.keys(actors)) {
    const tr = tracks.get(id);
    const hs = (tr.heads || []).map((h) => `head dent ${h.dent} @${h.t.toFixed(2)} dir [${h.dir.map((v) => v.toFixed(2))}]`).join(" ");
    const end = evalTrack(tr, DURATION - 0.05);
    console.log(`  ${id}: ${hs || "-"} · end ${end.clip} at [${end.root.x.toFixed(2)}, ${end.root.z.toFixed(2)}]`);
  }
}
