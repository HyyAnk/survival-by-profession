// Writes the H3 test stage `episodes/_h3_wave1b_living/`: wave 1 (rest) of the move list, the LIVING side
// (clips/combat2.js) on real scenes —
//   1) bare hands: jab -> cross -> hook -> uppercut -> knee in a clinch -> elbow -> side kick (the dead staggers and
//      comes again after each; the side kick puts it down)
//   2) a bat: `fend` (shoved off with the shaft held crosswise, it does not kill) -> the kill when it comes again
//   3) a bat pins one of the dead to a wall (`pin` -> `pin_hold`, its side `z_pinned`), a knife ally kills it
//   4) `brace` under a machete while a charge comes, the kill
//   5) the floor fight: knocked down -> `ground_guard` -> pounced on -> `ground_push_off` (it is thrown off) ->
//      `ground_roll_away` -> `getup_kneel` -> turns, `brace` -> the knife kill when it comes again
//   6) recoils of the living from claws: `hit_head`, `hit_gut`, `hit_stagger`; a fast get-up (`getup_fast`)
//   node pipeline/h3/motion-wave1b-living.mjs     then node pipeline/h3/motion-check.mjs episodes/_h3_wave1b_living
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, ensureDir } from "../lib/common.mjs";

const ENGINE = path.join(ROOT, "channel", "h3", "engine");
const imp = (f) => import(pathToFileURL(path.join(ENGINE, f)).href);
const { getClip } = await imp("clips/index.js");
const { dimsForRig } = await imp("motion-ik.js");

const OUT = path.join(ROOT, "episodes", "_h3_wave1b_living");
const R = Math.PI / 2;
// scene start times (each scene on its own patch of the floor, x = 10 * k)
const T = [0, 11.5, 19.5, 27, 33.5, 47];
const DURATION = 54;

const Z = ["z1", "z2", "z3", "z4", "z5", "z6"];
const cast = {
  rig: "d",
  actors: {
    fk: { height: 1.02, shirt: "#c7d3d8", hair: "crop", hairColor: "#6a6e73", trousers: "#262b33", shoes: "#22262b", expr: "grim" },
    fa: { height: 1.03, shirt: "#324c64", vest: "#1e242a", hair: "swept_crop", hairColor: "#282320", trousers: "#1c2530", shoes: "#22262b", melee: "bat", expr: "grim" },
    fp: { height: 1.02, hoodie: "#3a3e47", trousers: "#1c1e23", shoes: "#5d4737", cap: "#1d1f25", melee: "pipe", expr: "grim" },
    fc: { height: 0.99, coat: "#4a4038", trousers: "#1c1e23", shoes: "#3b2f27", hair: "crop", hairColor: "#2a2422", melee: "knife", expr: "grim" },
    fb: { height: 1.0, shirt: "#6d7f5a", trousers: "#262b33", shoes: "#3b2f27", hair: "crop", hairColor: "#3a2c22", melee: "machete", expr: "grim" },
    fv: { height: 1.0, hoodie: "#5a4a3c", trousers: "#1c1e23", shoes: "#3b2f27", melee: "knife", expr: "grim" },
    fr: { height: 1.01, shirt: "#8a5a44", trousers: "#262b33", shoes: "#22262b", hair: "crop", hairColor: "#2a2422", expr: "grim" },
    ...Object.fromEntries(Z.map((id, i) => [id, {
      zombie: true, height: 0.98 + (i % 3) * 0.02, expr: "dead_snarl", trousers: ["#2d3548", "#2f3238", "#3a3530"][i % 3], shoes: "#4e3c2f",
      ...[{ shirt: "#8f8676" }, { coat: "#4d5257", hair: "messy_zombie", hairColor: "#282c26" }, { shirt: "#725056", hair: "curly_bun", hairColor: "#1d1714" }, { shirt: "#5f6b52" }][i % 4],
    }])),
  },
};

const world = {
  name: "H3 wave 1b living test (night lot, cine look)",
  background: "#070b12",
  fog: { color: "#0a111c", density: 0.03 },
  look: { mode: "cine", tone: "aces", exposure: 1.08, env: 0.16, ao: { radius: 0.35, intensity: 1 }, bloom: { strength: 0.3, radius: 0.6, threshold: 1.12 }, dof: null, vignette: 0.35 },
  textures: { floorConcrete: { file: "common/floor_concrete.jpg", repeatX: 1, repeatY: 1 }, wallHall: { file: "common/wall_corridor.jpg", repeatX: 1, repeatY: 1 } },
  lights: [
    { type: "hemisphere", sky: "#6a84b4", ground: "#1b1f2a", intensity: 0.62 },
    { id: "key", type: "directional", color: "#ffe9d2", intensity: 1.9, pos: [30, 11, 13], target: [25, 0.9, 0], castShadow: true, shadowSize: 4096, shadowRadius: 4, bounds: [-34, 34, 12, -12], far: 60 },
    { id: "rimCool", type: "directional", color: "#7fa6ff", intensity: 2.6, pos: [20, 4.2, -3], target: [25, 1, 0.5] },
  ],
  fx: {},
  prefabs: [
    { type: "floor_plane", pos: [25, 0, 0], size: [110, 60], tex: "floorConcrete", repeat: [25, 14], color: "#566070" },
    { type: "wall_box", pos: [25, 5, -18], size: [110, 10, 0.2], tex: "wallHall", repeat: [14, 2] },
    // the wall the pinned one is pressed against (scene 3): its face at z = -1.02
    { type: "wall_box", pos: [20, 1.3, -1.12], size: [3.2, 2.6, 0.2], tex: "wallHall", repeat: [1, 1] },
  ],
};

const speedOf = (clipName, id) => {
  const c = getClip(clipName);
  const D = dimsForRig(cast.rig, cast.actors[id]);
  return (c.stride / c.dur) * D.k * D.scale;
};
const cam = (t0, t1, pos0, look0, pos1 = pos0, look1 = look0, fov = 40) => ({ t0, t1, fov, pos0, pos1, look0, look1, ease: "smoothstep" });

const actors = {};
const contacts = [];
const hit = (by, on, o = {}) => contacts.push({ kind: "attack", t: "meet", by, on, move: "auto", ...o });
const fighter = (id, x, z = 0.5, yaw = R, clip = "brace") => (actors[id] = { motion: { start: { pos: [x, z], yaw }, segs: [{ t0: 0, clip }] } });
// one of the dead: waits, then at t0 comes at `target` and does not stop until something stops it
const dead = (id, x, target, t0, gait = "z_run", z = 0.5, gap = 0.55) => {
  const tx = actors[target].motion.start.pos[0];
  const arrive = t0 + (Math.abs(x - tx) - gap) / speedOf(gait, id) + 0.5;
  actors[id] = { motion: { start: { pos: [x, z], yaw: x > tx ? -R : R }, segs: [{ t0: 0, clip: "z_idle" }, { t0, clip: gait, to: { actor: target, gap, at: t0 }, arrive, through: true, fade: 0.35 }, { t0: arrive, clip: "z_grapple", fade: 0.3 }] } };
};

// --- 1) bare hands: the punch chain, the clinch knee, the elbow, the side kick
fighter("fk", 0);
dead("z1", 2.4, "fk", T[0] + 0.2, "z_shamble", 0.5, 0.6);
hit("fk", "z1", { move: "punch_jab", after: "brace" });
hit("fk", "z1", { move: "punch_cross", after: "brace", dt: 0.5 });
hit("fk", "z1", { move: "punch_hook", after: "brace", dt: 0.55 });
hit("fk", "z1", { move: "punch_uppercut", after: "brace", dt: 0.55 });
hit("fk", "z1", { move: "knee_clinch", point: "chest", after: "brace", dt: 0.9 });
hit("fk", "z1", { move: "elbow", after: "brace", dt: 0.9 });
hit("fk", "z1", { move: "kick_side", point: "chest", after: "brace", dt: 0.9, then: [] });

// --- 2) the bat: fend, then the kill when it comes again
fighter("fa", 10);
dead("z2", 15.4, "fa", T[1] + 0.3, "z_run");
hit("fa", "z2", { move: "fend", point: "chest", from: T[1] });
hit("fa", "z2", { dt: 0.45, gap: 1.0 });

// --- 3) the pin: one of the dead stands at a wall; a pipe pins it, a knife ally kills it
fighter("fp", 20, 0.75, Math.PI, "idle_alert");
actors.z3 = { motion: { start: { pos: [20, -0.8], yaw: 0 }, segs: [{ t0: 0, clip: "z_idle" }] } };
fighter("fc", 21.6, 0.2, -R, "idle_alert");
actors.fc.motion.segs.push({ t0: T[2] + 1.6, clip: "walk", to: [20.75, -0.25], arrive: T[2] + 3.0, fade: 0.3 }, { t0: T[2] + 3.0, clip: "brace", face: { actor: "z3", at: T[2] + 3.0 }, fade: 0.3 });
hit("fp", "z3", { move: "pin", t: T[2] + 1.2, point: "chest", holdFor: 3.2 });
hit("fc", "z3", { move: "knife_thrust", t: T[2] + 3.6, point: "head", fall: "z_dead_knees" });

// --- 4) brace under a machete while the dead charge, then the kill
fighter("fb", 30);
dead("z4", 36.0, "fb", T[3] + 0.5, "z_run");
hit("fb", "z4", { from: T[3] });

// --- 5) the floor fight
const tk = T[4] + 1.7; // the claw that knocks him down
fighter("fv", 40, 0.5, R, "brace");
dead("z5", 44.5, "fv", T[4] + 0.2, "z_run");
hit("z5", "fv", { move: "z_claw_high", t: tk, point: "chest", result: "knockdown", strength: 1.1, after: "z_idle", then: [
  { dt: 1.3, clip: "ground_guard", fade: 0.45 },
  { dt: 3.1, clip: "ground_push_off", fade: 0.3 },
  { dt: 5.0, clip: "ground_roll_away", fade: 0.3 },
  { dt: 6.6, clip: "getup_kneel", fade: 0.2 },
  { dt: 7.65, clip: "brace", yaw: R, fade: 0.55 },
] });
hit("z5", "fv", { move: "z_pounce_floor", t: tk + 1.7, point: "chest", strength: 0.5, after: false, id: "pounce" });
contacts.push({ kind: "bite", t0: "@pounce+0.1", t1: tk + 4.3, by: "z5", on: "fv", point: "nearest", fade: 0.3 });
contacts.push({ kind: "hold", t0: tk + 3.2, t1: tk + 4.3, by: "fv", limb: "handL", on: "z5", point: "shoulderR", hand: "flat", strut: true, fade: 0.2, release: tk + 4.25 });
contacts.push({ kind: "hold", t0: tk + 3.2, t1: tk + 4.3, by: "fv", limb: "handR", on: "z5", point: "shoulderL", hand: "flat", strut: true, fade: 0.2, release: tk + 4.25 });
// the push that throws it off is a blow of its own (`ground_push_off` as an attack: a push -> its knockdown off the crouch)
hit("fv", "z5", { move: "ground_push_off", t: tk + 4.3, point: "chest", approach: false, after: false, then: [
  { dt: 1.7, clip: "z_getup_back", fade: 0.3 },
  { dt: 3.8, clip: "z_grapple", fade: 0.4 },
] });
hit("fv", "z5", { from: tk + 7.9 });

// --- 6) recoils of the living from claws, then a shove; down and up fast
fighter("fr", 50);
dead("z6", 53.2, "fr", T[5] + 0.3, "z_run");
hit("z6", "fr", { move: "z_claw_high", point: "head", strength: 0.9, after: "z_grapple" });
hit("z6", "fr", { move: "z_claw_swipe", point: "chest", strength: 0.9, dt: 1.1, after: "z_grapple" });
hit("z6", "fr", { move: "z_claw_high", point: "chest", strength: 1.4, dt: 1.3, after: "z_grapple" });
hit("fr", "z6", { move: "shove", point: "chest", result: "knockdown", dt: 0.4, from: T[5] + 6.2 });

const scene = {
  title: "H3 wave 1b living test",
  duration: DURATION,
  capsuleRadius: 0.2,
  audio: {},
  camera: {
    fov: 40,
    shots: [
      cam(T[0], T[1], [1.6, 1.3, 6.4], [1.6, 0.9, 0.5], [1.4, 1.2, 5.8], [1.4, 0.9, 0.5]),
      cam(T[1], T[2], [11.8, 1.3, 6.4], [11.8, 0.9, 0.5], [11.6, 1.2, 5.8], [11.6, 0.9, 0.5]),
      cam(T[2], T[3], [22.6, 1.5, 4.8], [20.3, 0.9, -0.3], [22.2, 1.4, 4.4], [20.3, 0.9, -0.3]),
      cam(T[3], T[4], [31.8, 1.3, 6.4], [31.8, 0.9, 0.5], [31.6, 1.2, 5.8], [31.6, 0.9, 0.5]),
      cam(T[4], T[5], [41.6, 1.6, 6.0], [41.2, 0.5, 0.4], [41.4, 1.5, 5.6], [41.2, 0.5, 0.4]),
      cam(T[5], DURATION, [51.6, 1.3, 6.4], [51.6, 0.9, 0.5], [51.4, 1.2, 5.8], [51.4, 0.9, 0.5]),
    ],
  },
  actors,
  contacts,
  shots: [],
};

ensureDir(OUT);
const write = (name, data) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(data, null, 1) + "\n", "utf8");
write("world.json", world);
write("cast.json", cast);
write("scene.json", scene);
console.log(`[H3 WAVE 1B LIVING] wrote ${OUT} (${DURATION}s, ${Object.keys(cast.actors).length} actors, ${contacts.length} contacts)`);
