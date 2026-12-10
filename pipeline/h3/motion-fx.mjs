// Writes the H3 FX demo stage `episodes/_h3_fx_test/` (docs/h3-fx-roadmap.md, first pass F0–F4):
//   a night lot, a fire burning from the start, eight of the dead shambling in — at 5 s a gas tank goes up among them:
//   flash, fireball, smoke, dust ring, sparks, debris, shake; the near ones are thrown, lose limbs and burn (char,
//   scorched patches, embers), the middle ones are knocked down and get up, the far ones flinch; the living jolt.
//   Then the aftermath: scorch, the fire it leaves, a smoke column, smouldering bodies.
//   node pipeline/h3/motion-fx.mjs      then: node pipeline/h3/build.mjs episodes/_h3_fx_test --skip-check
//                                         node pipeline/h3/snapshot.mjs episodes/_h3_fx_test --at "4.9,5.1,5.4,6,8,12"
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, ensureDir } from "../lib/common.mjs";

const ENGINE = path.join(ROOT, "channel", "h3", "engine");
const imp = (f) => import(pathToFileURL(path.join(ENGINE, f)).href);
const { getClip } = await imp("clips/index.js");
const { dimsForRig } = await imp("motion-ik.js");

const OUT = path.join(ROOT, "episodes", "_h3_fx_test");
const R = Math.PI / 2;
const DURATION = 16;
const BLAST = { t: 5.0, at: [7, 0], size: 1.2 };

const Z = ["z1", "z2", "z3", "z4", "z5", "z6", "z7", "z8"];
const cast = {
  rig: "d",
  actors: {
    you: { height: 1, hoodie: "#a4462e", trousers: "#1c1e23", shoes: "#5d4737", cap: "#1d1f25", backpack: "#4b4737", pistol: true, expr: "focused" },
    lh: { height: 1.0, coat: "#4a4038", trousers: "#1c1e23", shoes: "#3b2f27", hair: "crop", hairColor: "#2a2422", expr: "panic" },
    ...Object.fromEntries(Z.map((id, i) => [id, {
      zombie: true, height: 0.97 + (i % 3) * 0.025, expr: "dead_snarl", trousers: ["#2d3548", "#2f3238", "#3a3530"][i % 3], shoes: "#4e3c2f",
      ...[{ shirt: "#8f8676" }, { coat: "#4d5257", hair: "messy_zombie", hairColor: "#282c26" }, { shirt: "#725056", hair: "curly_bun", hairColor: "#1d1714" }, { shirt: "#5f6b52" }][i % 4],
    }])),
  },
};

const h = (i, n) => {
  const x = Math.sin((i + 1) * n) * 43758.5453;
  return x - Math.floor(x);
};
const world = {
  name: "H3 FX demo (night lot, cine look, soft + glowing fire)",
  background: "#05080e",
  fog: { color: "#0a1019", density: 0.032 },
  // owner 2026-12-09: fire / smoke "mềm và rực hơn" — the cine look with a stronger bloom
  look: { mode: "cine", tone: "aces", exposure: 1.05, env: 0.12, ao: { radius: 0.35, intensity: 1 }, bloom: { strength: 0.5, radius: 0.65, threshold: 1.0 }, dof: null, vignette: 0.38 },
  textures: { floorConcrete: { file: "common/floor_concrete.jpg", repeatX: 1, repeatY: 1 }, wallHall: { file: "common/wall_corridor.jpg", repeatX: 1, repeatY: 1 } },
  lights: [
    { type: "hemisphere", sky: "#4f6690", ground: "#15181f", intensity: 0.45 },
    { id: "moon", type: "directional", color: "#9db6e8", intensity: 1.1, pos: [-6, 12, 10], target: [4, 0.8, 0], castShadow: true, shadowSize: 4096, shadowRadius: 4, bounds: [-22, 22, 14, -14], far: 46 },
    { id: "rimCool", type: "directional", color: "#7fa6ff", intensity: 1.4, pos: [12, 4, -8], target: [5, 1, 0] },
  ],
  fx: {},
  prefabs: [
    { type: "floor_plane", pos: [4, 0, 0], size: [70, 50], tex: "floorConcrete", repeat: [16, 12], color: "#4d5563" },
    { type: "wall_box", pos: [4, 5, -15], size: [70, 10, 0.2], tex: "wallHall", repeat: [10, 2] },
  ],
};

const speedOf = (clipName, id) => {
  const c = getClip(clipName);
  const D = dimsForRig(cast.rig, cast.actors[id]);
  return (c.stride / c.dur) * D.k * D.scale;
};

// where each of the dead is at the blast: three near (< 3.1 m), three in the middle (3.1–6.6 m), two far (6.6–10.8 m)
const AT_BLAST = {
  z1: [6.4, 0.6], z2: [7.6, -0.9], z3: [8.1, 1.2],
  z4: [4.2, -1.6], z5: [9.9, 2.6], z6: [5.2, 3.6],
  z7: [12.6, -4.5], z8: [13.8, 3.2],
};
const WALK_FROM = 1.0;
const actors = {};
for (const id of Z) {
  const p = AT_BLAST[id], v = speedOf("z_shamble", id) * 0.8;
  const start = [p[0] + v * (BLAST.t - WALK_FROM), p[1]];
  actors[id] = { motion: { start: { pos: start, yaw: -R }, segs: [
    { t0: 0, clip: "z_idle" },
    { t0: WALK_FROM + h(Z.indexOf(id), 3.3) * 0.3, clip: "z_shamble", to: [p[0] - v * 6, p[1]], arrive: BLAST.t + 6, fade: 0.4 },
  ] } };
}
actors.you = { motion: { start: { pos: [-3.2, 2.4], yaw: R }, segs: [{ t0: 0, clip: "idle_alert" }] } };
actors.lh = { motion: { start: { pos: [-0.6, -2.4], yaw: R }, segs: [{ t0: 0, clip: "idle_alert" }] } };

const cam = (t0, t1, pos0, look0, pos1 = pos0, look1 = look0, fov = 42) => ({ t0, t1, fov, pos0, pos1, look0, look1, ease: "smoothstep" });

// the last shot: close on one of the burnt dead (z2 lands near [8.6, -2.0]) — the char, scorched patches, embers
// pulled back + up: a burning body sat at the lens (out of focus = 4 white bokeh blobs, 2026-12-10)
const CLOSE = cam(12.4, DURATION, [12.9, 2.6, 2.3], [8.2, 0.25, -2.0], [12.5, 2.45, 1.9], [8.2, 0.25, -2.0], 38);

const scene = {
  title: "H3 FX demo",
  duration: DURATION,
  capsuleRadius: 0.2,
  audio: {},
  primaryShooter: "you",
  fxWind: [0.45, 0.08],
  camera: {
    fov: 42,
    shots: [
      cam(0, 8.6, [-7.5, 3.4, 10.5], [5.5, 1.0, 0.0], [-7.0, 3.3, 10.0], [5.8, 1.0, 0.0]),
      cam(8.6, 12.4, [13.5, 2.8, -6.8], [6.0, 0.4, 0.6], [13.0, 2.6, -6.3], [6.0, 0.4, 0.6]),
      CLOSE,
    ],
  },
  actors,
  contacts: [],
  shots: [],
  fx: [
    // a fire that burns from the start (the warm light of the lot)
    { kind: "fire", at: [-1.5, -7.5], t: 0, w: 0.9, h: 1.0 },
    // a far smoke column for depth
    { kind: "smoke", at: [16, -11], t: 0, w: 1.6, dark: 0.12, rate: 2 },
    // the gas tank
    { kind: "explosion", at: BLAST.at, t: BLAST.t, size: BLAST.size, debris: 22, linger: 10, burn: { dur: 10 } },
  ],
};

ensureDir(OUT);
const write = (name, data) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(data, null, 1) + "\n", "utf8");
write("world.json", world);
write("cast.json", cast);
write("scene.json", scene);
console.log(`[H3 FX TEST] wrote ${OUT} (${DURATION}s, ${Object.keys(cast.actors).length} actors, ${scene.fx.length} fx events)`);
