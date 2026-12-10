// H3 demo: cut in half at the waist (owner 2026-12-10, "cắt đôi", docs/h3-death-kinds.md) — engine/cut.js + clips/cut.js
// (`blade_cut_waist`, `z_cut_drop`) + motion-track.js (attacks with `cut: true`, and `cut` contacts):
//   z1  shambles at a man with a machete: cut at the waist — the legs carry on a step and topple, the upper half drops and
//       crawls on at him by its arms; he finishes it with a blow to the head
//   z2  chases down a street into a wire strung across it at waist height (`cut` contact, no striker): the legs run on a
//       little and fall forward, the upper half drops and lies clawing
//   z3  stands still, cut from the side: the legs topple away from the blow
// node pipeline/h3/motion-cut.mjs [--probe] → episodes/_h3_cut_test (then build / snapshot as any H3 test)
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, ensureDir } from "../lib/common.mjs";

const ENGINE = path.join(ROOT, "channel", "h3", "engine");
const imp = (f) => import(pathToFileURL(path.join(ENGINE, f)).href);
const OUT = path.join(ROOT, "episodes", "_h3_cut_test");
const DURATION = 13;
const RIG = "d";

const zlook = (i) => ({ zombie: true, height: 0.96 + (i % 3) * 0.02, expr: "dead_snarl", trousers: ["#2d3548", "#3a3530", "#2f3238"][i % 3], shoes: "#4e3c2f",
  ...[{ shirt: "#8f8676" }, { shirt: "#725056" }, { coat: "#4d5257", hair: "messy_zombie", hairColor: "#282c26" }][i % 3] });
const cast = { rig: RIG, actors: {
  h1: { height: 1.02, shirt: "#5a4a3a", trousers: "#2f3540", shoes: "#3a2e24", hair: "short_crop", hairColor: "#2a2420", melee: "machete", expr: "grim" },
  h3: { height: 1.0, hoodie: "#4a3a52", trousers: "#1c1e23", shoes: "#5d4737", melee: "machete", expr: "grim" },
  z1: zlook(0), z2: zlook(1), z3: zlook(2),
} };
const face = (from, to) => Math.atan2(to[0] - from[0], to[1] - from[1]);
const stand = (p, to, clip) => ({ motion: { start: { pos: p, yaw: face(p, to) }, segs: [{ t0: 0, clip }] } });
const WIRE_Z = 0.2;
const actors = {
  // A: the machete at the waist, then the head
  h1: stand([-4, -1.2], [-4, 1], "blade_ready"),
  z1: { motion: { start: { pos: [-4, 2.4], yaw: Math.PI }, segs: [{ t0: 0, clip: "z_shamble", to: [-4, 0.0], arrive: 2.6, through: true }] } },
  // B: the wire across the street
  z2: { motion: { start: { pos: [3.2, 6.5], yaw: Math.PI }, segs: [{ t0: 3.2, clip: "z_chase", to: [3.2, -4], arrive: 3.2 + 10.5 / 2.4, through: true }] } },
  // C: from the side, standing
  h3: stand([9.3, 1.0], [8, 1.0], "blade_ready"),
  z3: { motion: { start: { pos: [8, 1.0], yaw: Math.PI * 0.9 }, segs: [{ t0: 0, clip: "z_idle" }] } },
};
const contacts = [
  { kind: "attack", t: 2.6, by: "h1", on: "z1", move: "blade_cut_waist", cut: true },
  { kind: "attack", t: 4.9, by: "h1", on: "z1", move: "blade_floor", point: "head", result: "kill" },
  { kind: "cut", t: "WIRE", actor: "z2" },
  { kind: "attack", t: 10.4, by: "h3", on: "z3", move: "blade_cut_waist", cut: true },
];

const box = (x, y0, y1, z0, z1, w, color) => ({ type: "wall_box", pos: [x, (y0 + y1) / 2, (z0 + z1) / 2], size: [w, y1 - y0, z1 - z0], color, cast: true });
const prefabs = [
  { type: "floor_plane", pos: [2, 0, 0], size: [40, 34], tex: "floorConcrete", repeat: [10, 9], color: "#646a74" },
  // B: two posts and the wire between them, at the height of a waist
  box(1.6, 0, 1.3, WIRE_Z - 0.06, WIRE_Z + 0.06, 0.12, "#4a4440"),
  box(4.8, 0, 1.3, WIRE_Z - 0.06, WIRE_Z + 0.06, 0.12, "#4a4440"),
  box(3.2, 0.93, 0.945, WIRE_Z - 0.008, WIRE_Z + 0.008, 3.2, "#2a2a2c"),
];
const world = {
  name: "H3 cut in half demo",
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
  title: "H3 cut in half test",
  duration: DURATION,
  capsuleRadius: 0.2,
  audio: {},
  fx: [],
  camera: { fov: 38, shots: [
    cam(0, 5.6, [-0.6, 1.7, -3.2], [-4, 0.8, 0.6], [-0.9, 1.6, -3.0], [-4, 0.5, 0.4], 40),
    cam(5.6, 9.4, [7.4, 1.6, -1.6], [3.2, 0.7, 0.6], [7.2, 1.5, -1.4], [3.2, 0.4, 0.2], 38),
    cam(9.4, DURATION, [8.4, 1.5, -2.6], [8.2, 0.7, 1.0], [8.3, 1.4, -2.4], [8.4, 0.4, 1.2], 38),
  ] },
  actors,
  contacts,
  shots: [],
};

// (the wire: when z2's waist reaches it — its chase runs at a constant pace from 3.2 s)
{
  await imp("clips/index.js");
  const { compileSceneTracks, rootAt } = await imp("motion-track.js");
  const { dimsForRig } = await imp("motion-ik.js");
  const probe = { ...scene, contacts: contacts.filter((c) => c.t !== "WIRE") };
  const tr = compileSceneTracks(probe, Object.entries(cast.actors), (id, cfg) => dimsForRig(RIG, cfg)).get("z2");
  let tw = 4;
  for (let t = 3.2; t < DURATION; t += 0.01) if (rootAt(tr, t).z <= WIRE_Z + 0.05) { tw = t; break; }
  contacts[2].t = +tw.toFixed(2);
}

ensureDir(OUT);
const write = (name, data) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(data, null, 1) + "\n", "utf8");
write("world.json", world);
write("cast.json", cast);
write("scene.json", scene);
console.log(`[H3 CUT] wrote ${OUT} (${DURATION}s, ${Object.keys(actors).length} actors, wire at ${contacts[2].t}s)`);

if (process.argv.includes("--probe")) {
  const { compileSceneTracks, evalTrack } = await imp("motion-track.js");
  const { dimsForRig } = await imp("motion-ik.js");
  const sc = JSON.parse(fs.readFileSync(path.join(OUT, "scene.json"), "utf8"));
  const tracks = compileSceneTracks(sc, Object.entries(cast.actors), (id, cfg) => dimsForRig(RIG, cfg));
  for (const id of Object.keys(actors)) {
    const tr = tracks.get(id);
    const cs = (tr.cuts || []).map((c) => `cut @${c.t.toFixed(2)} vel [${c.vel.map((v) => v.toFixed(2))}] from ${c.from ? c.from.map((v) => v.toFixed(1)) : "-"}`).join(" ");
    const segs = tr.segs ? tr.segs.map((s) => `${s.clip}@${s.t0.toFixed(2)}`).join(" ") : "";
    const end = evalTrack(tr, DURATION - 0.05);
    console.log(`  ${id}: ${cs || "-"} · end ${end.clip} at [${end.root.x.toFixed(2)}, ${end.root.z.toFixed(2)}]\n      ${segs}`);
  }
}
