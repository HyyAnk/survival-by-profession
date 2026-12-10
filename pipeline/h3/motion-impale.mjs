// H3 demo: run through / pinned (owner 2026-12-10, "bị ghim / xuyên", docs/h3-death-kinds.md) — engine/impale.js +
// clips/impale.js + motion-track.js `impale` contacts. A wall, a crossbowman in front of it, six of the dead:
//   z1  a bolt through the head, against the wall: thrown back onto it and hung there, dead
//   z2  a thrown spear through the body, against the wall: pinned there alive, struggling at the thrower
//   z3  a bolt in the body, nothing behind: a jolt, it walks on with the bolt in it
//   z4  an arrow through the thigh: down, it crawls on with it in
//   z5  lying face down, a rebar driven down through its back: stuck to the ground, clawing
//   z6  lying face down, a stake driven down through its head: dead, pinned
// node pipeline/h3/motion-impale.mjs [--probe] → episodes/_h3_impale_test (then build / snapshot as any H3 test)
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, ensureDir } from "../lib/common.mjs";

const ENGINE = path.join(ROOT, "channel", "h3", "engine");
const imp = (f) => import(pathToFileURL(path.join(ENGINE, f)).href);
const OUT = path.join(ROOT, "episodes", "_h3_impale_test");
const DURATION = 16;
const RIG = "d";
const WALL = 4; // the wall's face toward the scene (z); the wall is behind the dead, the crossbowman in front of them
const XB = [0, -5.5]; // the crossbowman

const zlook = (i) => ({ zombie: true, height: 0.96 + (i % 3) * 0.02, expr: "dead_snarl", trousers: ["#2d3548", "#2f3238", "#3a3530"][i % 3], shoes: "#4e3c2f",
  ...[{ shirt: "#8f8676" }, { coat: "#4d5257", hair: "messy_zombie", hairColor: "#282c26" }, { shirt: "#725056" }, { shirt: "#5f6b52" }][i % 4] });
const cast = { rig: RIG, actors: {
  xb: { height: 1, shirt: "#3f5a4a", trousers: "#2f3540", shoes: "#3a2e24", hair: "short_crop", hairColor: "#2a2420",
    items: [{ id: "bow", params: { variant: "crossbow", loaded: true }, hand: "R", aim: true }] },
  ...Object.fromEntries([1, 2, 3, 4, 5, 6].map((i) => [`z${i}`, zlook(i)])) } };

const face = (from, to) => Math.atan2(to[0] - from[0], to[1] - from[1]);
const stand = (p, clip = "z_idle") => ({ motion: { start: { pos: p, yaw: face(p, XB) }, segs: [{ t0: 0, clip }] } });
const walk = (from, to, arrive) => ({ motion: { start: { pos: from, yaw: face(from, to) }, segs: [{ t0: 0, clip: "z_shamble", to, arrive }] } });
const lie = (p, yaw) => ({ motion: { start: { pos: p, yaw }, segs: [{ t0: 0, clip: "z_crawl" }] } });
const actors = {
  // (he turns onto each one he shoots)
  xb: { motion: { start: { pos: XB, yaw: face(XB, [-4, WALL - 0.9]) }, segs: [{ t0: 0, clip: "longgun_aim" },
    { t0: 4.6, clip: "longgun_aim", face: { actor: "z3", at: 5.6 }, fade: 0.4 }, { t0: 6.6, clip: "longgun_aim", face: { actor: "z4", at: 7.4 }, fade: 0.4 }] } },
  z1: stand([-4, WALL - 0.9]),
  z2: stand([-1.6, WALL - 1.0]),
  z3: walk([1.8, WALL - 1.2], [1.2, -2.5], 13),
  z4: walk([4.2, WALL - 1.0], [3.4, -2], 13),
  z5: lie([-3.2, -1.6], Math.PI / 2),
  z6: lie([-0.6, -2.4], -Math.PI / 2),
};
const contacts = [
  { kind: "impale", t: 1.5, actor: "z1", by: "xb", item: "bolt", zone: "head", pin: "wall", wall: [-4.1, WALL] },
  { kind: "impale", t: 3.6, actor: "z2", from: [-2.2, 1.9, -3.8], item: "spear", zone: "torso", pin: "wall", wall: [-1.9, WALL] },
  { kind: "impale", t: 5.8, actor: "z3", by: "xb", item: "bolt", zone: "torso" },
  { kind: "impale", t: 7.6, actor: "z4", by: "xb", item: "arrow", zone: "leg", side: "L" },
  { kind: "impale", t: 10.0, actor: "z5", from: [-3.4, 3.2, -2.3], item: "rebar", zone: "torso", pin: "ground", flight: 0.22 },
  { kind: "impale", t: 12.4, actor: "z6", from: [-0.9, 3.0, -2.6], item: "stake", zone: "head", pin: "ground", flight: 0.2 },
];

const box = (x, y0, y1, z0, z1, w, color) => ({ type: "wall_box", pos: [x, (y0 + y1) / 2, (z0 + z1) / 2], size: [w, y1 - y0, z1 - z0], color, cast: true });
const prefabs = [
  { type: "floor_plane", pos: [0, 0, 0], size: [40, 34], tex: "floorConcrete", repeat: [10, 9], color: "#646a74" },
  box(0, 0, 3.2, WALL, WALL + 0.3, 14, "#7a6e62"),
];
const world = {
  name: "H3 pinned / run through demo",
  background: "#6f7c98",
  fog: { color: "#8a91a3", density: 0.012 },
  look: { mode: "cine", tone: "aces", exposure: 1.1, env: 0.25, ao: { radius: 0.35, intensity: 1 }, bloom: { strength: 0.3, radius: 0.5, threshold: 1.1 }, dof: null, vignette: 0.3 },
  textures: { floorConcrete: { file: "common/floor_concrete.jpg", repeatX: 1, repeatY: 1 } },
  lights: [
    { type: "hemisphere", sky: "#a9b4cc", ground: "#4a443e", intensity: 1.0 },
    { id: "sun", type: "directional", color: "#ffd2a8", intensity: 1.6, pos: [12, 14, -10], target: [0, 0.5, 1], castShadow: true, shadowSize: 4096, shadowRadius: 3, bounds: [-16, 16, 16, -16], far: 60 },
  ],
  fx: {},
  prefabs,
};
const cam = (t0, t1, pos0, look0, pos1 = pos0, look1 = look0, fov = 38) => ({ t0, t1, fov, pos0, pos1, look0, look1, ease: "smoothstep" });
const scene = {
  title: "H3 pinned test",
  duration: DURATION,
  capsuleRadius: 0.2,
  audio: {},
  fx: [],
  camera: { fov: 38, shots: [
    // beside the crossbowman: him in the foreground, the wall and z1, z2 ahead
    cam(0, 3.0, [4.2, 2.1, -8.6], [-2.2, 1.0, 2.4], [4.0, 2.0, -8.2], [-2.4, 1.0, 2.6], 44),
    // along the wall, close: the spear goes in, z1 hangs by the bolt
    cam(3.0, 5.2, [2.6, 1.7, 1.6], [-3.0, 1.25, WALL - 0.5], [2.4, 1.65, 1.8], [-3.0, 1.2, WALL - 0.5], 38),
    // z3 walks on with the bolt, z4 goes down
    cam(5.2, 9.4, [-2.5, 2.2, -3.5], [2.6, 0.8, 1.5], [-2.2, 2.0, -3.2], [2.6, 0.5, 0.5], 42),
    // the two on the ground
    cam(9.4, 14.2, [-5.5, 3.2, -6.5], [-1.9, 0.3, -2.0], [-5.0, 3.0, -6.0], [-1.9, 0.2, -2.0], 40),
    // the wall again, from the other end: z1 hung by the bolt nearest, z2 pinned by the spear behind
    cam(14.2, DURATION, [-7.4, 1.8, 1.4], [-2.6, 1.25, WALL - 0.5], [-7.0, 1.75, 1.6], [-2.6, 1.2, WALL - 0.5], 36),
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
console.log(`[H3 IMPALE] wrote ${OUT} (${DURATION}s, ${Object.keys(actors).length} actors)`);

if (process.argv.includes("--probe")) {
  await imp("clips/index.js");
  const { compileSceneTracks, evalTrack } = await imp("motion-track.js");
  const { dimsForRig } = await imp("motion-ik.js");
  const sc = JSON.parse(fs.readFileSync(path.join(OUT, "scene.json"), "utf8"));
  const tracks = compileSceneTracks(sc, Object.entries(cast.actors), (id, cfg) => dimsForRig(RIG, cfg));
  for (const id of Object.keys(actors)) {
    const tr = tracks.get(id);
    const im = (tr.impales || []).map((e) => `${e.item}/${e.zone}/${e.pin} @${e.t.toFixed(2)} (from ${e.launch.toFixed(2)})`).join(" ");
    const end = evalTrack(tr, DURATION - 0.1);
    console.log(`  ${id}: ${im || "-"} · end ${end.clip} at [${end.root.x.toFixed(2)}, ${end.root.z.toFixed(2)}]`);
  }
}
