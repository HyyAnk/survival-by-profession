// Writes the H3 pace test stage `episodes/_h3_pace_test/`: the owner's speed scale (engine/pace.js, 100 % = a person's
// walk) side by side — nine lanes, everyone sets off at the same moment and goes straight on at its pace:
//   z_wander 20 % · z_crawl_hurt 40 % · z_crawl 60 % · walk + carry 90 % · walk 100 % · jog + heavy 140 % · z_chase 160 % ·
//   jog 200 % · sprint 280 %
// The generator MEASURES every lane off the compiled tracks and prints the table (metres per second, % of the walk).
//   node pipeline/h3/motion-pace.mjs     then build + render like any stage
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, ensureDir } from "../lib/common.mjs";

const ENGINE = path.join(ROOT, "channel", "h3", "engine");
const imp = (f) => import(pathToFileURL(path.join(ENGINE, f)).href);
await imp("clips/index.js");
const { dimsForRig } = await imp("motion-ik.js");
const { compileSceneTracks, rootAt } = await imp("motion-track.js");
const { PACE, paceMps } = await imp("pace.js");

const OUT = path.join(ROOT, "episodes", "_h3_pace_test");
const R = Math.PI / 2;
const DURATION = 11;
const GO = 1.0;

// lane: [id, pace, mods, zombie, lying]
const LANES = [
  ["z20", "z_wander", [], true],
  ["z40", "z_crawl_hurt", [], true, true],
  ["z60", "z_crawl", [], true, true],
  ["h90", "walk", ["carry"], false],
  ["h100", "walk", [], false],
  ["h140", "jog", ["heavy"], false],
  ["z160", "z_chase", [], true],
  ["h200", "jog", [], false],
  ["h280", "sprint", [], false],
];
const Z_LOOKS = [{ shirt: "#8f8676" }, { coat: "#4d5257", hair: "messy_zombie", hairColor: "#282c26" }, { shirt: "#725056", hair: "curly_bun", hairColor: "#1d1714" }, { shirt: "#5f6b52" }];
const H_LOOKS = [{ hoodie: "#5a4a3c" }, { shirt: "#2b4257" }, { hoodie: "#3a3e47", cap: "#1d1f25" }, { coat: "#4a4038" }, { shirt: "#6a3d3a" }];
let zi = 0, hi = 0;
const cast = {
  rig: "d",
  actors: Object.fromEntries(LANES.map(([id, , , zombie]) => [id, zombie
    ? { zombie: true, height: 1, expr: "dead_snarl", trousers: "#2d3548", shoes: "#4e3c2f", ...Z_LOOKS[zi++ % Z_LOOKS.length] }
    : { height: 1, trousers: "#1c1e23", shoes: "#3b2f27", hair: "crop", hairColor: "#2a2422", expr: "focused", ...H_LOOKS[hi++ % H_LOOKS.length] }])),
};

const h = (i, n) => {
  const x = Math.sin((i + 1) * n) * 43758.5453;
  return x - Math.floor(x);
};
const orbs = [];
for (let i = 0; i < 40; i++) {
  const teal = i % 5 === 3;
  orbs.push({ type: "glow_orb", pos: [-6 + h(i, 12.9898) * 50, 2.6 + h(i, 78.233) * 3.2, -12 - h(i, 39.425) * 4], r: 0.08 + h(i, 4.1) * 0.12, color: teal ? "#6fc7ff" : "#ffae55", power: teal ? 3.2 : 4.2 });
}
const world = {
  name: "H3 pace test (night lot, cine look)",
  background: "#070b12",
  fog: { color: "#0a111c", density: 0.018 },
  look: { mode: "cine", tone: "aces", exposure: 1.15, env: 0.2, ao: { radius: 0.35, intensity: 1 }, bloom: { strength: 0.3, radius: 0.6, threshold: 1.12 }, dof: null, vignette: 0.3 },
  textures: { floorConcrete: { file: "common/floor_concrete.jpg", repeatX: 1, repeatY: 1 }, wallHall: { file: "common/wall_corridor.jpg", repeatX: 1, repeatY: 1 } },
  lights: [
    { type: "hemisphere", sky: "#6a84b4", ground: "#1b1f2a", intensity: 0.8 },
    { id: "key", type: "directional", color: "#ffe9d2", intensity: 1.9, pos: [10, 16, 14], target: [14, 0.9, 0], castShadow: true, shadowSize: 4096, shadowRadius: 4, bounds: [-24, 24, 14, -14], far: 60 },
    { id: "rimCool", type: "directional", color: "#7fa6ff", intensity: 2.0, pos: [0, 4.2, -8], target: [12, 1, 0] },
  ],
  fx: {},
  prefabs: [
    { type: "floor_plane", pos: [20, 0, 0], size: [80, 60], tex: "floorConcrete", repeat: [18, 14], color: "#566070" },
    { type: "wall_box", pos: [20, 5, -18], size: [80, 10, 0.2], tex: "wallHall", repeat: [10, 2] },
    ...orbs,
  ],
};

const actors = {};
LANES.forEach(([id, pace, mods, zombie, lying], i) => {
  const z = (i - (LANES.length - 1) / 2) * 1.5;
  actors[id] = {
    motion: {
      start: { pos: [0, z], yaw: R },
      segs: [
        { t0: 0, clip: lying ? "z_prone_reach" : zombie ? "z_idle" : "idle_alert" },
        // (`pace` and no `arrive`: the core works out the time from the way; `through`: no slowing toward the far end)
        { t0: GO, pace, mods, to: [60, z], through: true, fade: 0.35 },
      ],
    },
  };
});

const cam = (t0, t1, pos0, look0, pos1 = pos0, look1 = look0, fov = 42) => ({ t0, t1, fov, pos0, pos1, look0, look1, ease: "smoothstep" });
const scene = {
  title: "H3 pace test",
  duration: DURATION,
  capsuleRadius: 0.2,
  audio: {},
  camera: {
    fov: 42,
    shots: [
      // from behind and above the start line, down the lanes: the gaps that open ARE the speeds
      cam(0, 6.5, [-10.5, 7.4, 0], [7, 0.2, 0], [-9.5, 7.8, 0], [9, 0.2, 0]),
      // then from the side: the slow ones (the dead that drift and crawl) against a person's walk
      cam(6.5, DURATION, [4.6, 2.0, 11.0], [4.6, 0.8, 0], [6.2, 1.9, 10.6], [6.2, 0.8, 0]),
    ],
  },
  actors,
};

// --- measure
{
  const entries = Object.entries(cast.actors);
  const dimsOf = (id, cfg) => dimsForRig(cfg.rig ?? cast.rig, cfg);
  const tracks = compileSceneTracks(scene, entries, dimsOf);
  const speed = (id) => (rootAt(tracks.get(id), 9).x - rootAt(tracks.get(id), 4).x) / 5;
  const base = speed("h100");
  console.log("  lane   pace           mods     m/s    % of the walk   (the scale says)");
  for (const [id, pace, mods] of LANES) {
    const v = speed(id), want = paceMps(pace, dimsOf(id, cast.actors[id]), mods);
    console.log(`  ${id.padEnd(6)} ${pace.padEnd(14)} ${(mods.join("+") || "-").padEnd(7)} ${v.toFixed(2).padStart(5)}   ${((v / base) * 100).toFixed(0).padStart(4)} %          (${(PACE[pace].pct * 100).toFixed(0)} %${mods.length ? " x " + mods.join(" x ") : ""} = ${want.toFixed(2)} m/s)`);
  }
}

ensureDir(OUT);
const write = (name, data) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(data, null, 1) + "\n", "utf8");
write("world.json", world);
write("cast.json", cast);
write("scene.json", scene);
console.log(`[H3 PACE TEST] wrote ${OUT} (${DURATION}s, ${LANES.length} lanes)`);
