// Writes the H3 hero-highlight MOTION test stage `episodes/_h3_hero_motion/` (world.json, cast.json, scene.json):
// the highlight (engine/hero.js) judged in motion, not on stills —
//   wide, still camera:   the hero walks, then runs across the hall; a person walks the other way IN FRONT of the hero,
//                         two people stand in front of the path, three behind it (the line must come and go cleanly)
//   wide, panning camera: the run, camera following
//   push-in:              stop -> draw -> aim -> two shots; the camera goes from wide to medium (the automatic fade of the line)
//   medium, tracking:     the hero walks on, one of the dead crosses in front
//   node pipeline/h3/hero-highlight-test.mjs [--look toon|cine] [--hero on|off] [--out <episode dir>]
// `--hero off` writes the same stage without `world.hero`: frame-by-frame (on - off) is the highlight alone.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, ensureDir } from "../lib/common.mjs";

const args = process.argv.slice(2);
const opt = (name, def) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? args[i + 1] : def;
};
const CINE = opt("--look", "toon") === "cine";
const HERO_ON = opt("--hero", "on") !== "off";
const OUT = path.resolve(opt("--out", path.join(ROOT, "episodes", "_h3_hero_motion")));

const ENGINE = path.join(ROOT, "channel", "h3", "engine");
const imp = (f) => import(pathToFileURL(path.join(ENGINE, f)).href);
await imp("clips/index.js");
const { compileSceneTracks, evalTrack, worldJoints } = await imp("motion-track.js");
const { dimsForRig } = await imp("motion-ik.js");

const R = Math.PI / 2;

// --- cast (rig v3 D): the hero wears the one saturated garment, the extras are pulled 75 % towards grey (the colour layer)
const mute = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  const c = [n >> 16, (n >> 8) & 255, n & 255];
  const g = 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
  return "#" + c.map((x) => Math.round((x + (g - x) * 0.75) * 0.82).toString(16).padStart(2, "0")).join("");
};
const actors = {
  you: { height: 1, hoodie: "#c8472b", trousers: "#23262d", shoes: "#5d4737", cap: "#1d1f25", backpack: "#4b4737", pistol: true, expr: "focused" },
  e1: { height: 1, hair: "crop", hairColor: "#3a2a20", coat: mute("#2f6fb0"), trousers: "#2b2e35", shoes: "#3a3530", expr: "panic" },
  e2: { height: 1, hair: "swept_crop", hairColor: "#1c1a19", shirt: mute("#b8342e"), trousers: "#30343b", shoes: "#2a2522", expr: "panic" },
  e3: { height: 1, cap: mute("#2f5d3a"), hoodie: mute("#3d8f5a"), trousers: "#2c2f35", shoes: "#4e3c2f", expr: "shout" },
  e4: { height: 1, hair: "crop", hairColor: "#6a4a30", coat: mute("#c9a227"), trousers: "#34373c", shoes: "#2b2926", expr: "surprised" },
  e5: { height: 1, hair: "swept_crop", hairColor: "#2a2019", shirt: mute("#8a4fb0"), vest: mute("#d0672a"), trousers: "#2f333a", shoes: "#3a3530", expr: "panic" },
  e6: { height: 1, cap: mute("#b03a48"), hoodie: mute("#d0672a"), trousers: "#2b2e35", backpack: mute("#2f6fb0"), shoes: "#5d4737", expr: "sad" },
};
const ZSHIRT = ["#8f8676", "#7d8272", "#86786c", "#8a8f86", "#7a7468", "#90897c"];
for (let i = 1; i <= 6; i++) actors[`z${i}`] = { height: 1, zombie: true, shirt: ZSHIRT[i - 1], trousers: i % 2 ? "#2d3548" : "#3a3631", shoes: "#4e3c2f", seed: i * 1.7, expr: "dead_snarl" };
const cast = { rig: "d", actors };

// --- world: the two looks of the still comparison (episodes/_h3_hero_test)
const orbs = [];
for (let i = 0; i < 16; i++) {
  const h = (n) => {
    const x = Math.sin((i + 1) * n) * 43758.5453;
    return x - Math.floor(x);
  };
  const teal = i % 5 === 3;
  orbs.push({ type: "glow_orb", pos: [-11 + h(12.9898) * 22, 2.5 + h(78.233) * 3.0, -6 - h(39.425) * 9], r: 0.08 + h(4.1) * 0.12, color: teal ? "#6fc7ff" : "#ffae55", power: teal ? 3.2 : 4.2 });
}
const world = CINE
  ? {
      name: "H3 hero highlight in motion (night, cine look)",
      background: "#070b12",
      fog: { color: "#0a111c", density: 0.04 },
      look: { mode: "cine", tone: "aces", exposure: 1.0, env: 0.14, ao: { radius: 0.35, intensity: 1.0 }, bloom: { strength: 0.32, radius: 0.6, threshold: 1.12 }, dof: null, vignette: 0.4 },
      textures: { floorConcrete: { file: "common/floor_concrete.jpg", repeatX: 1, repeatY: 1 }, wallHall: { file: "common/wall_corridor.jpg", repeatX: 1, repeatY: 1 } },
      lights: [
        { type: "hemisphere", sky: "#5f78a6", ground: "#151821", intensity: 0.5 },
        { id: "key", type: "directional", color: "#ffe9d2", intensity: 1.85, pos: [2.5, 5.6, 6.5], target: [-1, 0.9, 0], castShadow: true, shadowSize: 4096, shadowRadius: 5, bounds: [-12, 12, 7, -7], far: 30 },
        { id: "rimCool", type: "directional", color: "#7fa6ff", intensity: 3.0, pos: [-6.0, 4.2, -3.0], target: [-1, 1.0, 0.5] },
        { id: "rimWarm", type: "directional", color: "#ff9d4d", intensity: 1.7, pos: [5.0, 2.6, -3.5], target: [-1, 1.1, 0.5] },
      ],
      prefabs: [
        { type: "floor_plane", pos: [0, 0, 0], size: [60, 60], tex: "floorConcrete", repeat: [14, 14], color: "#566070" },
        { type: "wall_box", pos: [0, 5, -18], size: [60, 10, 0.2], tex: "wallHall", repeat: [8, 2] },
        ...orbs,
      ],
      fx: {},
    }
  : {
      name: "H3 hero highlight in motion (default look)",
      background: "#0b1016",
      outline: 0.45,
      textures: { floorConcrete: { file: "common/floor_concrete.jpg", repeatX: 6, repeatY: 4 }, wallHall: { file: "common/wall_corridor.jpg", repeatX: 6, repeatY: 1 } },
      lights: [
        { type: "hemisphere", sky: "#5a6e92", ground: "#191b22", intensity: 1.0 },
        { id: "key", type: "directional", color: "#fff0e0", intensity: 1.5, pos: [2.5, 5.6, 6.5], target: [-1, 0.9, 0], castShadow: true, shadowSize: 4096, bounds: [-12, 12, 7, -7], far: 30 },
        { id: "rim", type: "directional", color: "#8fb0ff", intensity: 2.1, pos: [-6.0, 4.2, -2.4], target: [-1, 1.0, 0.5] },
        { type: "point", color: "#ffb26a", intensity: 1.3, distance: 9, decay: 1.4, pos: [4.6, 2.4, -2.2] },
      ],
      prefabs: [
        { type: "floor_plane", pos: [0, 0, 0], size: [36, 26], tex: "floorConcrete" },
        { type: "wall_box", pos: [0, 2.4, -7], size: [36, 4.8, 0.2], tex: "wallHall", repeat: [6, 1] },
      ],
      fx: {},
    };
if (HERO_ON) world.hero = { actor: "you" };

// --- scene
const cam = (t0, t1, pos0, look0, pos1 = pos0, look1 = look0, fov = 40, ease = "smoothstep") => ({ t0, t1, fov, pos0, pos1, look0, look1, ease });
const DURATION = 12;
const T = { shot1: 6.8, shot2: 8.4 };
const HZ = 0.4; // the hero's line across the hall
const idle = (pos, yaw, extra = {}) => ({ motion: { start: { pos, yaw }, segs: [{ t0: 0, clip: "idle_alert" }], ...extra } });
const scene = {
  title: "H3 hero highlight in motion",
  duration: DURATION,
  capsuleRadius: 0.2,
  audio: {},
  primaryShooter: "you",
  camera: {
    fov: 40,
    shots: [
      cam(0, 2.8, [-2.5, 2.7, 11.5], [-2.5, 0.9, 0]), // wide, still (the hero ≈ 22 % of the frame height)
      cam(2.8, 4.6, [-2.5, 2.7, 11.5], [-2.5, 0.9, 0], [0.5, 2.7, 11.5], [0.5, 0.9, 0]), // the same take, panning with the run
      cam(4.6, 9.4, [0.5, 2.7, 11.5], [0.5, 0.9, 0], [1.4, 1.5, 4.6], [1.0, 1.12, 0.4]), // push-in: wide -> medium (≈ 58 %)
      cam(9.4, DURATION, [1.0, 1.4, 4.0], [0.6, 1.1, 0.4], [3.0, 1.4, 4.0], [2.6, 1.1, 0.4]), // medium, tracking the walk (≈ 68 %)
    ],
  },
  actors: {
    you: {
      motion: {
        start: { pos: [-6.2, HZ], yaw: R },
        segs: [
          { t0: 0, clip: "idle_alert" },
          { t0: 0.8, clip: "walk", to: [-3.8, HZ], fade: 0.4 },
          { t0: 2.8, clip: "run", to: [0.4, HZ], fade: 0.4 },
          { t0: 4.6, clip: "idle_alert", yaw: R, fade: 0.45 },
          { t0: 9.6, clip: "walk", to: [2.6, HZ], fade: 0.4 },
        ],
        upper: [
          { t0: 5.0, clip: "pistol_draw", fade: 0.12 },
          { t0: 5.86, clip: "pistol_aim", fade: 0.08 },
          { t0: 9.2, clip: "pistol_low", fade: 0.6 },
        ],
        aim: [
          { t0: 5.7, t1: 7.4, target: { actor: "z1", y: 1.6 }, fade: 0.3 },
          { t0: 7.4, t1: 9.2, target: { actor: "z2", y: 1.6 }, fade: 0.32 },
        ],
      },
    },
    // in front of the hero's line (nearer the camera): they cover the hero as it passes
    e1: idle([-4.6, 1.9], 0.9),
    e2: {
      motion: {
        start: { pos: [-1.6, 2.1], yaw: R },
        segs: [
          { t0: 0, clip: "idle_alert" },
          { t0: 6.85, clip: "startle_back", fade: 0.08 },
          { t0: 7.37, clip: "backpedal", to: [-3.0, 2.2], fade: 0.14 },
          { t0: 8.9, clip: "idle_alert", yaw: R, fade: 0.5 },
        ],
      },
    },
    e4: {
      motion: {
        start: { pos: [1.6, 1.3], yaw: -R },
        segs: [
          { t0: 0, clip: "idle_alert" },
          { t0: 0.4, clip: "walk", to: [-5.6, 1.3], fade: 0.4 },
          { t0: 6.6, clip: "idle_alert", yaw: -R, fade: 0.45 },
        ],
      },
    },
    // behind the line: the hero passes in front of them
    e3: idle([-3.0, -1.0], 1.2),
    e5: idle([-0.7, -1.5], 1.0),
    e6: idle([1.9, -1.9], 1.3),
    // the dead
    z1: {
      motion: {
        start: { pos: [6.6, 0.6], yaw: -R },
        segs: [
          { t0: 0, clip: "z_shamble", to: [3.3, 0.6], phase: 0.3 },
          { t0: T.shot1, clip: "z_dead_back", fade: 0.06 },
        ],
      },
    },
    z2: {
      motion: {
        start: { pos: [9.6, -0.3], yaw: -R },
        segs: [
          { t0: 0, clip: "z_shamble", to: [6.4, -0.2], phase: 0.7 },
          { t0: 7.0, clip: "z_run", to: [3.6, 0.1], fade: 0.4 },
          { t0: T.shot2, clip: "z_dead_crumple", fade: 0.08 },
        ],
      },
    },
    // crosses in front of the hero in the closing medium shot
    z3: { motion: { start: { pos: [8.4, 2.0], yaw: -R }, segs: [{ t0: 0, clip: "z_shamble", to: [2.0, 2.0], phase: 0.1 }, { t0: DURATION + 1, clip: "z_idle", fade: 0.4 }] } },
    z4: { motion: { start: { pos: [8.0, -2.0], yaw: -R }, segs: [{ t0: 0, clip: "z_shamble", to: [4.6, -1.9], phase: 0.5 }, { t0: DURATION + 1, clip: "z_idle", fade: 0.4 }] } },
    z5: { motion: { start: { pos: [10.6, 0.9], yaw: -R }, segs: [{ t0: 0, clip: "z_shamble", to: [7.2, 0.9], phase: 0.85 }, { t0: DURATION + 1, clip: "z_idle", fade: 0.4 }] } },
    z6: { motion: { start: { pos: [11.4, -1.3], yaw: -R }, segs: [{ t0: 0, clip: "z_shamble", to: [8.1, -1.2], phase: 0.2 }, { t0: DURATION + 1, clip: "z_idle", fade: 0.4 }] } },
  },
  shots: [],
};

// --- shot targets from the compiled tracks (where the head is at the moment of the shot)
const entries = Object.entries(cast.actors);
const tracks = compileSceneTracks(scene, entries, (id, cfg) => dimsForRig(cfg.rig ?? cast.rig, cfg));
const at = (id, t, joint) => {
  const tr = tracks.get(id);
  const w = worldJoints(tr, evalTrack(tr, t))[joint];
  return [Number(w.x.toFixed(3)), Number(w.y.toFixed(3)), Number(w.z.toFixed(3))];
};
scene.shots = [
  { t: T.shot1, actor: "you", target: at("z1", T.shot1, "headP") },
  { t: T.shot2, actor: "you", target: at("z2", T.shot2, "headP") },
];

ensureDir(OUT);
const write = (name, data) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(data, null, 1) + "\n", "utf8");
write("world.json", world);
write("cast.json", cast);
write("scene.json", scene);
console.log(`[H3 HERO MOTION] wrote ${OUT} (${DURATION}s, ${CINE ? "cine" : "toon"} look, hero highlight ${HERO_ON ? "on" : "off"})`);
