// Writes the H3 fall test stage `episodes/_h3_fall_test/`: the fall system, one way down per cause x zone x direction —
//   1) SHOT: head / belly / leg, from the front, from either side, from behind (seven of the dead)
//   2) STRUCK: legs swept, a blow from the side; THROWN: something big and fast from the front and from behind
//   3) from a HEIGHT: the dead walk off / go over an edge (front, back), the living jump down (feet) and fall (front)
//   node pipeline/h3/motion-falls.mjs     then build + render like any stage
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, ensureDir } from "../lib/common.mjs";

const ENGINE = path.join(ROOT, "channel", "h3", "engine");
const imp = (f) => import(pathToFileURL(path.join(ENGINE, f)).href);
const { getClip } = await imp("clips/index.js");
const { dimsForRig } = await imp("motion-ik.js");
const { compileTrack, trackEvents } = await imp("motion-track.js");

const OUT = path.join(ROOT, "episodes", "_h3_fall_test");
const R = Math.PI / 2;
const DURATION = 28.5;
const CUT = [10.6, 19.4];

const cast = {
  rig: "d",
  actors: {
    gun: { height: 1, hoodie: "#3a3e47", trousers: "#1c1e23", shoes: "#5d4737", cap: "#1d1f25", backpack: "#4b4737", pistol: true, expr: "focused" },
    fm: { height: 1.03, shirt: "#324c64", vest: "#1e242a", hair: "swept_crop", hairColor: "#282320", trousers: "#1c2530", shoes: "#22262b", melee: "bat", expr: "grim" },
    lh: { height: 1.0, shirt: "#c7d3d8", hair: "crop", hairColor: "#6a6e73", trousers: "#262b33", shoes: "#22262b", expr: "focused" },
    lh2: { height: 0.99, coat: "#4a4038", trousers: "#1c1e23", shoes: "#3b2f27", hair: "crop", hairColor: "#2a2422", expr: "panic" },
    ...Object.fromEntries(["zs1", "zs2", "zs3", "zs4", "zs5", "zs6", "zs7", "zm1", "zm2", "zm3", "zm4", "zh1", "zh2"].map((id, i) => [id, {
      zombie: true, height: 0.98 + (i % 3) * 0.02, expr: "dead_snarl", trousers: ["#2d3548", "#2f3238", "#3a3530"][i % 3], shoes: "#4e3c2f",
      ...[{ shirt: "#8f8676" }, { coat: "#4d5257", hair: "messy_zombie", hairColor: "#282c26" }, { shirt: "#725056", hair: "curly_bun", hairColor: "#1d1714" }, { shirt: "#5f6b52" }][i % 4],
    }])),
  },
};

const h = (i, n) => {
  const x = Math.sin((i + 1) * n) * 43758.5453;
  return x - Math.floor(x);
};
const orbs = [];
for (let i = 0; i < 40; i++) {
  const teal = i % 5 === 3;
  orbs.push({ type: "glow_orb", pos: [-12 + h(i, 12.9898) * 48, 2.4 + h(i, 78.233) * 3.2, -8 - h(i, 39.425) * 8], r: 0.08 + h(i, 4.1) * 0.12, color: teal ? "#6fc7ff" : "#ffae55", power: teal ? 3.2 : 4.2 });
}
const world = {
  name: "H3 contact test (night lot, cine look)",
  background: "#070b12",
  fog: { color: "#0a111c", density: 0.03 },
  look: { mode: "cine", tone: "aces", exposure: 1.08, env: 0.16, ao: { radius: 0.35, intensity: 1 }, bloom: { strength: 0.3, radius: 0.6, threshold: 1.12 }, dof: null, vignette: 0.35 },
  textures: { floorConcrete: { file: "common/floor_concrete.jpg", repeatX: 1, repeatY: 1 }, wallHall: { file: "common/wall_corridor.jpg", repeatX: 1, repeatY: 1 } },
  lights: [
    { type: "hemisphere", sky: "#6a84b4", ground: "#1b1f2a", intensity: 0.62 },
    { id: "key", type: "directional", color: "#ffe9d2", intensity: 1.9, pos: [18, 11, 13], target: [12, 0.9, 0], castShadow: true, shadowSize: 4096, shadowRadius: 4, bounds: [-26, 26, 12, -12], far: 46 },
    { id: "rimCool", type: "directional", color: "#7fa6ff", intensity: 2.6, pos: [7, 4.2, -3], target: [12, 1, 0.5] },
    { id: "rimWarm", type: "directional", color: "#ff9d4d", intensity: 1.5, pos: [17, 2.6, -3.5], target: [12, 1.1, 0.5] },
  ],
  fx: {},
  prefabs: [
    { type: "floor_plane", pos: [12, 0, 0], size: [90, 60], tex: "floorConcrete", repeat: [21, 14], color: "#566070" },
    { type: "wall_box", pos: [12, 5, -18], size: [90, 10, 0.2], tex: "wallHall", repeat: [12, 2] },
    // a block 2.6 m high to fall from (scene 3)
    { type: "wall_box", pos: [35.5, 1.3, 0.5], size: [3, 2.6, 3.6], tex: "wallHall", repeat: [1, 1] },
    ...orbs,
  ],
};

const speedOf = (clipName, id) => {
  const c = getClip(clipName);
  const D = dimsForRig(cast.rig, cast.actors[id]);
  return (c.stride / c.dur) * D.k * D.scale;
};
const cam = (t0, t1, pos0, look0, pos1 = pos0, look1 = look0, fov = 40) => ({ t0, t1, fov, pos0, pos1, look0, look1, ease: "smoothstep" });



// ---------------------------------------------------------------------------
// One line per fall: `{ kind: "fall", t, actor, cause, zone, from }` — the fall system picks the way down by cause x
// zone x the direction the hit comes from (the body falls AWAY from it), closes the eyes of one that is killed, and
// lets one that is only down get up again.
// ---------------------------------------------------------------------------
const actors = {};
const contacts = [];
const shots = [];
const stand = (id, x, z, yaw, clip = "z_idle") => (actors[id] = { motion: { start: { pos: [x, z], yaw }, segs: [{ t0: 0, clip }] } });

// --- 1) SHOT: seven of the dead, seven ways down
const GUN = [0, 0.5];
const targets = [
  // id, x, z, facing, zone, what the picture must show
  ["zs1", 4.0, 0.5, -R, "head"], //   faces the gun, head            -> dead, onto its back
  ["zs2", 5.2, -1.3, -R, "torso"], //  faces the gun, belly           -> folds, knees, onto its back; gets up
  ["zs3", 5.2, 2.3, -R, "leg"], //     faces the gun, right leg       -> the leg gives, down on its front; gets up
  ["zs4", 6.6, 0.5, 0, "head"], //     side-on (gun on its right)     -> dead, over to its LEFT
  ["zs5", 7.8, -1.3, Math.PI, "head"], // side-on (gun on its left)   -> dead, over to its RIGHT
  ["zs6", 7.8, 2.3, R, "head"], //     its back to the gun, head      -> dead, forward onto its face
  ["zs7", 9.2, 0.5, R, "torso"], //    its back to the gun, body      -> thrown forward onto its hands; gets up
];
const aim = [];
targets.forEach(([id, x, z, yaw, zone], i) => {
  stand(id, x, z, yaw);
  const t = 1.7 + i * 1.25;
  shots.push({ t, actor: "gun", target: [x, zone === "head" ? 1.4 : zone === "leg" ? 0.4 : 1.0, z] });
  aim.push({ t0: t - 0.85, t1: t + 0.25, target: { actor: id, y: zone === "head" ? 1.4 : zone === "leg" ? 0.4 : 1.0 }, fade: 0.3, fadeOut: 0.2 });
  contacts.push({ kind: "fall", t: t + 0.03, actor: id, cause: "shot", zone, from: GUN, side: "R" });
});
actors.gun = {
  motion: {
    start: { pos: GUN, yaw: R },
    segs: [{ t0: 0, clip: "idle_alert" }],
    upper: [{ t0: 0.2, clip: "pistol_draw", fade: 0.12 }, { t0: 1.06, clip: "pistol_aim", fade: 0.08 }, { t0: CUT[0] - 0.4, clip: "pistol_low", fade: 0.5 }],
    aim,
  },
};

// --- 2) STRUCK and THROWN
actors.fm = { motion: { start: { pos: [20, 0.5], yaw: R }, segs: [{ t0: 0, clip: "idle_alert" }] } };
// (a) the legs swept from under it by a low blow from the front, then the blow on the ground
actors.zm1 = { motion: { start: { pos: [25.2, 0.5], yaw: -R }, segs: [{ t0: 0, clip: "z_idle" }, { t0: 10.9, clip: "z_run", to: { actor: "fm", gap: 0.55, at: 10.9 }, arrive: 12.9, through: true, fade: 0.35 }] } };
contacts.push({ kind: "attack", t: "meet", by: "fm", on: "zm1", move: "bat_low", point: "kneeL", result: "knockdown", then: [] });
contacts.push({ kind: "attack", t: "meet", dt: 0.9, by: "fm", on: "zm1", move: "auto" });
// (b) a blow into the body from its left: it goes over to its right — and (c) from its right: to its left
stand("zm2", 23.4, -1.6, 0);
contacts.push({ kind: "fall", t: 14.2, actor: "zm2", cause: "melee", zone: "torso", from: [24.4, -1.6], strength: 1.2 });
// (d) something big and fast from the front: folded, thrown a long way back — (e) from behind: thrown forward
stand("zm3", 22.6, 2.6, -R);
contacts.push({ kind: "fall", t: 15.6, actor: "zm3", cause: "vehicle", zone: "torso", from: [20.6, 2.6], strength: 1.5 });
stand("zm4", 21.4, -3.0, R);
contacts.push({ kind: "fall", t: 17.0, actor: "zm4", cause: "vehicle", zone: "torso", from: [19.4, -3.0], strength: 1.5 });

// --- 3) from a HEIGHT (the block is 2.6 m high, its edge at x = 37)
const TOP = 2.6;
const onTop = (id, x, z, yaw, clip) => (actors[id] = { motion: { start: { pos: [x, z], yaw, y: TOP }, segs: [{ t0: 0, clip }] } });
// one of the dead walks off the edge and lands on its front — it gets up
onTop("zh1", 35.6, 1.4, R, "z_idle");
actors.zh1.motion.segs.push({ t0: 19.6, clip: "z_shamble", to: [37.3, 1.4], arrive: 21.2, through: true, fade: 0.3 });
contacts.push({ kind: "fall", t: 21.2, actor: "zh1", cause: "height", land: "front" });
// one goes over backward and lands on its back
onTop("zh2", 37.15, 0.2, -R, "z_idle");
contacts.push({ kind: "fall", t: 22.6, actor: "zh2", cause: "height", land: "back" });
// the living: one jumps down and lands on its feet; one falls, lands on its front and picks itself up
onTop("lh", 37.15, -0.9, R, "idle_alert");
contacts.push({ kind: "fall", t: 23.8, actor: "lh", cause: "height", land: "feet" });
onTop("lh2", 37.15, 2.6, R, "idle_alert");
contacts.push({ kind: "fall", t: 25.0, actor: "lh2", cause: "height", land: "front" });

const scene = {
  title: "H3 fall test",
  duration: DURATION,
  capsuleRadius: 0.2,
  audio: {},
  primaryShooter: "gun",
  camera: {
    fov: 40,
    shots: [
      cam(0, CUT[0], [5.4, 4.6, 10.6], [6.2, 0.5, 0.5], [5.8, 4.2, 10.0], [6.6, 0.5, 0.5]),
      cam(CUT[0], CUT[1], [22.4, 4.0, 10.2], [22.6, 0.6, 0.0], [22.8, 3.6, 9.6], [23.0, 0.6, 0.0]),
      cam(CUT[1], DURATION, [41.0, 2.0, 8.4], [37.6, 1.3, 0.7], [40.6, 1.8, 8.0], [37.6, 1.2, 0.7]),
    ],
  },
  actors,
  contacts,
  shots,
};

ensureDir(OUT);
const write = (name, data) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(data, null, 1) + "\n", "utf8");
write("world.json", world);
write("cast.json", cast);
write("scene.json", scene);
console.log(`[H3 FALL TEST] wrote ${OUT} (${DURATION}s, ${Object.keys(cast.actors).length} actors, ${contacts.length} contacts)`);
