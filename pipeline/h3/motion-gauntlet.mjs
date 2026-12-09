// Writes the H3 motion test stage `episodes/_h3_motion_test/` (world.json, cast.json, scene.json):
// one continuous gauntlet for judging the motion core —
//   hero (pistol):  idle -> walk -> run -> stop -> draw -> aim -> fire
//   dead 3:         shamble -> head shot -> stiff fall backwards
//   dead 2:         shamble -> body shot -> knocked down -> gets up -> shamble -> head shot -> crumples forward
//   dead 1:         shamble -> run -> lunge to bite (misses) -> head shot -> crumples forward
//   runner:         idle -> startled -> backpedal
//   guard (long gun): walk in, gun at low ready -> raise -> aim -> fire
// The shot targets are read off the compiled motion tracks (where the head / chest is at the moment of the shot),
// so the stage stays right when a clip or a time changes: edit here, re-run, then build.
//   node pipeline/h3/motion-gauntlet.mjs
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, ensureDir } from "../lib/common.mjs";

const ENGINE = path.join(ROOT, "channel", "h3", "engine");
const imp = (f) => import(pathToFileURL(path.join(ENGINE, f)).href);
await imp("clips/index.js");
const { compileSceneTracks, evalTrack, worldJoints } = await imp("motion-track.js");
const { dimsForRig } = await imp("motion-ik.js");

const OUT = path.join(ROOT, "episodes", "_h3_motion_test");
const R = Math.PI / 2;

// --- cast (rig v3 D)
const cast = {
  rig: "d",
  actors: {
    hero: { height: 1, hoodie: "#3a3e47", trousers: "#1c1e23", shoes: "#5d4737", cap: "#1d1f25", backpack: "#4b4737", pistol: true, expr: "focused" },
    guard: { height: 1.02, shirt: "#2b4257", vest: "#1a2026", helmet: "#1d2329", trousers: "#1c2530", shoes: "#22262b", longGun: true, expr: "focused" },
    runner: { height: 0.97, coat: "#4a4038", trousers: "#1c1e23", shoes: "#3b2f27", hair: "crop", hairColor: "#2a2422", expr: "calm" },
    z1: { zombie: true, height: 1, coat: "#4d5257", hair: "messy_zombie", hairColor: "#282c26", trousers: "#2f3238", shoes: "#3a3530", expr: "dead_snarl" },
    z2: { zombie: true, height: 1, shirt: "#8f8676", trousers: "#2d3548", shoes: "#4e3c2f", expr: "dead_snarl" },
    z3: { zombie: true, height: 0.96, shirt: "#725056", hair: "curly_bun", hairColor: "#1d1714", trousers: "#2d3548", shoes: "#4e3c2f", expr: "dead_snarl" },
  },
};

// --- world: night lot, cine look (no depth of field: every actor must stay readable)
const h = (i, n) => {
  const x = Math.sin((i + 1) * n) * 43758.5453;
  return x - Math.floor(x);
};
const orbs = [];
for (let i = 0; i < 40; i++) {
  const teal = i % 5 === 3;
  orbs.push({
    type: "glow_orb",
    pos: [-14 + h(i, 12.9898) * 50, 2.4 + h(i, 78.233) * 3.2, -8 - h(i, 39.425) * 8],
    r: 0.08 + h(i, 4.1) * 0.12, color: teal ? "#6fc7ff" : "#ffae55", power: teal ? 3.2 : 4.2,
  });
}
const world = {
  name: "H3 motion test (night lot, cine look)",
  background: "#070b12",
  fog: { color: "#0a111c", density: 0.03 },
  look: { mode: "cine", tone: "aces", exposure: 1.08, env: 0.16, ao: { radius: 0.35, intensity: 1 }, bloom: { strength: 0.3, radius: 0.6, threshold: 1.12 }, dof: null, vignette: 0.35 },
  textures: {
    floorConcrete: { file: "common/floor_concrete.jpg", repeatX: 1, repeatY: 1 },
    wallHall: { file: "common/wall_corridor.jpg", repeatX: 1, repeatY: 1 },
  },
  lights: [
    { type: "hemisphere", sky: "#6a84b4", ground: "#1b1f2a", intensity: 0.62 },
    { id: "key", type: "directional", color: "#ffe9d2", intensity: 1.9, pos: [16, 11, 13], target: [10, 0.9, 0], castShadow: true, shadowSize: 4096, shadowRadius: 4, bounds: [-27, 27, 12, -12], far: 46 },
    { id: "rimCool", type: "directional", color: "#7fa6ff", intensity: 2.6, pos: [5, 4.2, -3], target: [10, 1, 0.5] },
    { id: "rimWarm", type: "directional", color: "#ff9d4d", intensity: 1.5, pos: [15, 2.6, -3.5], target: [10, 1.1, 0.5] },
  ],
  fx: {},
  prefabs: [
    { type: "floor_plane", pos: [10, 0, 0], size: [90, 60], tex: "floorConcrete", repeat: [21, 14], color: "#566070" },
    { type: "wall_box", pos: [10, 5, -18], size: [90, 10, 0.2], tex: "wallHall", repeat: [12, 2] },
    ...orbs,
  ],
};

// --- scene
const cam = (t0, t1, pos0, look0, pos1 = pos0, look1 = look0, fov = 40, ease = "smoothstep") => ({ t0, t1, fov, pos0, pos1, look0, look1, ease });
const DURATION = 22.2;
const T = { shot1: 7.3, shot2: 8.6, shot3: 15.5, shot4: 19.6 };
const CUT = [5.2, 10.1, 13.1, 17.8];
const scene = {
  title: "H3 motion test gauntlet",
  duration: DURATION,
  capsuleRadius: 0.2,
  audio: {},
  primaryShooter: "hero",
  camera: {
    fov: 40,
    shots: [
      cam(0, CUT[0], [-4.7, 1.3, 8.8], [-4.5, 0.95, 0.6], [-2.9, 1.3, 8.8], [-3.1, 0.95, 0.6]),
      cam(CUT[0], CUT[1], [2.9, 1.25, 7.3], [2.9, 0.9, 0.5], [3.2, 1.2, 6.9], [3.2, 0.85, 0.5]),
      cam(CUT[1], CUT[2], [6.4, 0.75, 4.0], [5.7, 0.5, -0.5], [6.0, 0.95, 4.2], [5.4, 0.75, -0.5]),
      cam(CUT[2], CUT[3], [17.6, 1.5, 9.9], [17.6, 0.9, 0.8], [17.3, 1.35, 9.0], [17.3, 0.85, 0.8]),
      cam(CUT[3], DURATION, [1.5, 1.2, 5.7], [1.5, 0.85, 0.3], [1.3, 1.1, 5.3], [1.3, 0.7, 0.3]),
    ],
  },
  actors: {
    hero: {
      motion: {
        start: { pos: [-7.7, 0.6], yaw: R },
        segs: [
          { t0: 0, clip: "idle_alert" },
          { t0: 1.2, clip: "walk", to: [-5.0, 0.6], fade: 0.4 },
          { t0: 3.4, clip: "run", to: [-0.2, 0.6], fade: 0.4 },
          { t0: 5.2, clip: "idle_alert", yaw: R, fade: 0.45 },
        ],
        upper: [
          { t0: 5.75, clip: "pistol_draw", fade: 0.12 },
          { t0: 6.61, clip: "pistol_aim", fade: 0.08 },
          { t0: CUT[1], clip: "pistol_low", fade: 0.6 },
          { t0: 17.9, clip: "pistol_aim", fade: 0.45 },
          { t0: 20.9, clip: "pistol_low", fade: 0.7 },
        ],
        aim: [
          { t0: 6.45, t1: 7.95, target: { actor: "z3", y: 1.6 }, fade: 0.3 },
          { t0: 7.95, t1: CUT[1], target: { actor: "z2", y: 1.2 }, fade: 0.32 },
          { t0: 18.0, t1: 20.7, target: { actor: "z2", y: 1.6 }, fade: 0.5 },
        ],
        look: [{ t0: CUT[1], t1: 18.0, target: { actor: "z2", y: 0.7 }, weight: 0.8, fade: 0.6 }],
      },
    },
    z3: {
      motion: {
        start: { pos: [7.4, 1.7], yaw: -R },
        segs: [
          { t0: 0, clip: "z_shamble", to: [3.5, 1.7], phase: 0.3 },
          { t0: T.shot1, clip: "z_dead_back", fade: 0.06 },
        ],
      },
    },
    z2: {
      motion: {
        start: { pos: [9.3, -0.5], yaw: -R },
        segs: [
          { t0: 0, clip: "z_shamble", to: [4.7, -0.5], phase: 0.7 },
          { t0: T.shot2, clip: "z_knockdown_back", fade: 0.07 },
          { t0: 10.7, clip: "z_getup_back", fade: 0.3 },
          { t0: 12.75, clip: "z_shamble", to: [2.0, 0.0], fade: 0.4 },
          { t0: T.shot4, clip: "z_dead_crumple", fade: 0.07 },
        ],
        hits: [{ t: T.shot2, dir: [1, 0], strength: 1.0, side: 0.5 }],
      },
    },
    z1: {
      motion: {
        start: { pos: [28.4, 0.4], yaw: -R },
        segs: [
          { t0: 0, clip: "z_shamble", to: [22.9, 0.4] },
          { t0: 13.2, clip: "z_run", to: [20.2, 0.4], fade: 0.4 },
          { t0: 14.05, clip: "z_lunge_bite", fade: 0.14 },
          { t0: T.shot3, clip: "z_dead_crumple", fade: 0.1 },
        ],
      },
    },
    runner: {
      motion: {
        start: { pos: [18.0, 0.4], yaw: R },
        segs: [
          { t0: 0, clip: "idle_alert" },
          { t0: 13.45, clip: "startle_back", fade: 0.08 },
          { t0: 13.97, clip: "backpedal", to: [16.2, 0.5], fade: 0.14 },
          { t0: 15.7, clip: "idle_alert", yaw: R, fade: 0.5 },
        ],
        look: [{ t0: 12.8, t1: DURATION, target: { actor: "z1", y: 1.0 }, weight: 0.9, fade: 0.5 }],
      },
      exprTracks: [{ t0: 15.3, t1: DURATION, expr: "panic" }],
    },
    guard: {
      motion: {
        start: { pos: [10.4, 2.2], yaw: R },
        segs: [
          { t0: 0, clip: "idle_alert" },
          { t0: 11.6, clip: "walk", to: [13.2, 2.2], fade: 0.4 },
          { t0: 13.6, clip: "idle_alert", yaw: R, fade: 0.4 },
        ],
        // the long gun is carried at low ready by itself (motion core); the upper track only raises and lowers it
        upper: [
          { t0: 13.95, clip: "longgun_raise", fade: 0.1 },
          { t0: 14.43, clip: "longgun_aim", fade: 0.08 },
          { t0: 17.1, clip: null, fade: 0.7 },
        ],
        aim: [{ t0: 14.1, t1: 17.1, target: { actor: "z1", y: 1.25 }, fade: 0.4, fadeOut: 0.6 }],
      },
    },
  },
  shots: [],
};

// --- shot targets from the compiled tracks
const entries = Object.entries(cast.actors);
const tracks = compileSceneTracks(scene, entries, (id, cfg) => dimsForRig(cfg.rig ?? cast.rig, cfg));
const at = (id, t, joint) => {
  const tr = tracks.get(id);
  const w = worldJoints(tr, evalTrack(tr, t))[joint];
  return [Number(w.x.toFixed(3)), Number(w.y.toFixed(3)), Number(w.z.toFixed(3))];
};
scene.shots = [
  { t: T.shot1, actor: "hero", target: at("z3", T.shot1, "headP") },
  { t: T.shot2, actor: "hero", target: at("z2", T.shot2, "chestP") },
  { t: T.shot3, actor: "guard", target: at("z1", T.shot3, "headP") },
  { t: T.shot4, actor: "hero", target: at("z2", T.shot4, "headP") },
];

ensureDir(OUT);
const write = (name, data) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(data, null, 1) + "\n", "utf8");
write("world.json", world);
write("cast.json", cast);
write("scene.json", scene);
console.log(`[H3 MOTION TEST] wrote ${OUT} (${DURATION}s, ${entries.length} actors, ${scene.shots.length} shots)`);
for (const s of scene.shots) console.log(`  shot ${s.t}s ${s.actor} -> ${s.target.join(", ")}`);
