// Writes the H3 test stage `episodes/_h3_bite_living/`: bites on the LIVING + turning on screen (2026-12-10,
// channel/h3/engine/clips/bite.js + clips/turn.js + engine/turn.js). Every group in its own place, all at once:
//   A front: the dead grabs a living one by the shoulders (z_grab_front -> z_clinch_bite); he holds the snapping face off
//     with a forearm across its throat (forearm_bar), then struggles (held_struggle), then breaks free (break_free: a
//     push that staggers it) and braces
//   B pulled down: grabbed the same way (he bars its throat), the dead hangs its weight on him and both go down (z_drag_down + pulled_down); on
//     his back he bars its throat (pinned_bar) under z_pin_bite — his arms give out and the bite lands on his neck
//   C a raised arm: he throws his left forearm up, it is caught and bitten (z_arm_bite + arm_guard_bitten); he tears it
//     free and staggers back clutching it (bitten_recoil_arm -> bitten_hold_arm)
//   D from behind: the dead catches one walking away (z_grab_back -> z_back_bite + back_grabbed) and bites his (right) shoulder;
//     a second living one kills it with a bat to the head; he staggers off clutching his neck (bitten_lurch_neck)
//   E turning: turn_slow (standing), turn_fast (standing), turn_wake (lying) — the look goes grey-green with them
//   node pipeline/h3/motion-bite-living.mjs [--probe]     then node pipeline/h3/motion-check.mjs episodes/_h3_bite_living
//   (--probe: face-to-skin gap of every bite, hand-to-spot gap of every hold, the turn look times)
//   pair strips: node pipeline/h3/motion-pair-strip.mjs episodes/_h3_bite_living --actors za,va --t0 1 --t1 8
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, ensureDir } from "../lib/common.mjs";

const ENGINE = path.join(ROOT, "channel", "h3", "engine");
const imp = (f) => import(pathToFileURL(path.join(ENGINE, f)).href);
const { getClip } = await imp("clips/index.js");
const { dimsForRig } = await imp("motion-ik.js");
const { compileSceneTracks, evalTrack, worldJoints, trackEvents } = await imp("motion-track.js");

const OUT = path.join(ROOT, "episodes", "_h3_bite_living");
const R = Math.PI / 2;
const DURATION = 14;

const living = (i, extra = {}) => ({
  height: [1, 0.98, 1.02, 0.99, 1.01][i % 5], trousers: ["#1c1e23", "#262b33", "#2b2620", "#1f2530"][i % 4], shoes: ["#5d4737", "#22262b", "#3b2f27"][i % 3],
  ...[{ hoodie: "#3a3e47", cap: "#1d1f25" }, { shirt: "#c7d3d8", hair: "crop", hairColor: "#6a6e73" }, { coat: "#4a4038", hair: "swept_crop", hairColor: "#282320" }, { shirt: "#324c64", vest: "#1e242a" }, { hoodie: "#5a4a3c", hair: "crop", hairColor: "#2a2422" }][i % 5],
  expr: "focused", ...extra,
});
const dead = (i) => ({
  zombie: true, height: 0.98 + (i % 3) * 0.02, expr: "dead_snarl", trousers: ["#2d3548", "#2f3238", "#3a3530"][i % 3], shoes: "#4e3c2f",
  ...[{ shirt: "#8f8676" }, { coat: "#4d5257", hair: "messy_zombie", hairColor: "#282c26" }, { shirt: "#725056", hair: "curly_bun", hairColor: "#1d1714" }][i % 3],
});
const cast = {
  rig: "d",
  actors: {
    va: living(0, { expr: "panic" }), za: dead(0),
    vb: living(1, { expr: "panic" }), zb: dead(1),
    vc: living(2, { expr: "panic" }), zc: dead(2),
    vd: living(3, { expr: "panic" }), zd: dead(0), hd: living(4, { melee: "bat", expr: "grim" }),
    ts: living(1), tf: living(3), tw: living(4, { expr: "dead_closed" }),
  },
};
const dimsOf = (id) => dimsForRig(cast.rig, cast.actors[id]);
const actors = {};
const contacts = [];
const motion = (id, x, z, yaw, segs, extra = {}) => (actors[id] = { motion: { start: { pos: [x, z], yaw }, segs, ...extra } });
const head = (id) => ({ actor: id, point: "head" });
const dur = (c) => getClip(c).dur;

// --- A) front grab -> forearm bar -> struggle -> break free  (x 0: the living at 0 facing +x, the dead comes from +x)
{
  const X = 0, TG = 1.3, TS = 5.0, TB = 7.2;
  motion("va", X, 0, R, [
    { t0: 0, clip: "idle_alert" },
    { t0: TG + 0.15, clip: "forearm_bar", fade: 0.3 },
    { t0: TS, clip: "held_struggle", fade: 0.35 },
    // the break: both palms into its chest (break_free's push lands at u 0.34)
    { t0: TB - 0.34 * dur("break_free"), clip: "break_free", fade: 0.35 },
    { t0: TB + 0.9, clip: "brace", fade: 0.25 },
  ], { look: [{ t0: 0.2, t1: TG + 0.2, target: head("za"), weight: 0.7 }, { t0: TB + 0.6, t1: DURATION, target: head("za"), weight: 0.7, fade: 0.4 }] });
  motion("za", X + 2.4, 0, -R, [
    { t0: 0, clip: "z_idle" },
    { t0: 0.1, clip: "z_chase", to: { actor: "va", gap: 0.86 }, arrive: TG, fade: 0.35 },
    { t0: TG, clip: "z_grab_front", to: { actor: "va", gap: 0.8 }, fade: 0.14 },
    { t0: TG + 0.6, clip: "z_clinch_bite", fade: 0.3 },
    // the push throws it back: it staggers, gathers itself and comes on again
    { t0: TB - 0.04, clip: "z_stagger_back", fade: 0.24 },
    { t0: TB + 0.2 + dur("z_stagger_back"), clip: "z_idle", fade: 0.4 },
    { t0: TB + 2.2, clip: "z_shamble", to: { actor: "va", gap: 0.9 }, arrive: TB + 4.6, fade: 0.4 },
  ]);
  contacts.push(
    // the dead: the face strains at his neck, the claws on his shoulders (its left hand on his right shoulder)
    { kind: "bite", t0: TG + 0.3, t1: TB - 0.3, by: "za", on: "va", point: "neck", hands: false, fade: 0.3, fadeOut: 0.3 },
    { kind: "hold", t0: TG + 0.32, t1: TS + 0.3, by: "za", limb: "handL", on: "va", point: "shoulderR", offset: [0, 0.02, 0.03], hand: "claw", fade: 0.2, fadeOut: 0.5, lean: 0 },
    { kind: "hold", t0: TG + 0.32, t1: TS + 0.3, by: "za", limb: "handR", on: "va", point: "shoulderL", offset: [0, 0.02, 0.03], hand: "claw", fade: 0.2, fadeOut: 0.5, lean: 0 },
    // the living: the forearm across its throat (a strut: the face cannot come closer), the other hand shoving its shoulder
    { kind: "hold", t0: TG + 0.2, t1: TS, by: "va", limb: "handR", on: "za", point: "neck", offset: [-0.09, 0, 0.02], strut: 0.6, hand: "fist", fade: 0.5, fadeOut: 0.3, lean: 0 },
    { kind: "hold", t0: TG + 0.35, t1: TS, by: "va", limb: "handL", on: "za", point: "shoulderR", offset: [0, -0.04, 0.03], strut: 0.8, hand: "flat", fade: 0.3, fadeOut: 0.3, lean: 0 },
    // then the palm on its face drives it back — its claws are torn off his shoulders (the other hand: held_struggle's own pose)
    { kind: "hold", t0: TS, t1: TB - 0.2, by: "va", limb: "handL", on: "za", point: "head", strut: 0.62, hand: "flat", fade: 0.3, fadeOut: 0.6, lean: 0 },
    // the break: both palms into its chest — a push, it staggers back (or as one `attack`: move "break_free", result "stagger")
    { kind: "strike", t: TB, by: "va", limb: "handR", on: "za", point: "chest", lean: 0, lead: 0.3, hold: 0.1, strength: 1.2 },
  );
}

// --- B) pulled down and bitten  (x 8)
{
  const X = 8, TG = 1.3, TD = 4.2, TL = TD + 5.2;
  motion("vb", X, 0, R, [
    { t0: 0, clip: "idle_alert" },
    { t0: TG + 0.15, clip: "forearm_bar", fade: 0.3 },
    { t0: TD, clip: "pulled_down", fade: 0.4 },
    { t0: TD + 1.6, clip: "pinned_bar", fade: 0.15 },
  ], { look: [{ t0: 0.2, t1: TG + 0.2, target: head("zb"), weight: 0.7 }] });
  motion("zb", X + 2.4, 0, -R, [
    { t0: 0, clip: "z_idle" },
    { t0: 0.1, clip: "z_chase", to: { actor: "vb", gap: 0.86 }, arrive: TG, fade: 0.35 },
    { t0: TG, clip: "z_grab_front", to: { actor: "vb", gap: 0.8 }, fade: 0.14 },
    { t0: TG + 0.6, clip: "z_clinch_bite", fade: 0.3 },
    { t0: TD - 0.1, clip: "z_drag_down", fade: 0.5 },
    { t0: TD + 1.6, clip: "z_pin_bite", fade: 0.15 },
  ]);
  contacts.push(
    { kind: "bite", t0: TG + 0.3, t1: TD + 0.2, by: "zb", on: "vb", point: "neck", hands: false, fade: 0.3, fadeOut: 0.7 },
    { kind: "hold", t0: TG + 0.32, t1: TD + 0.7, by: "zb", limb: "handL", on: "vb", point: "shoulderR", offset: [0, 0.02, 0.03], hand: "claw", fade: 0.2, fadeOut: 0.5, lean: 0 },
    { kind: "hold", t0: TG + 0.32, t1: TD + 0.7, by: "zb", limb: "handR", on: "vb", point: "shoulderL", offset: [0, 0.02, 0.03], hand: "claw", fade: 0.2, fadeOut: 0.5, lean: 0 },
    // (it lets go as they hit the floor, then the claws pin his shoulders)
    { kind: "hold", t0: TD + 1.3, t1: DURATION + 1, by: "zb", limb: "handL", on: "vb", point: "shoulderR", offset: [0, 0.02, 0.03], hand: "claw", fade: 0.4, lean: 0 },
    { kind: "hold", t0: TD + 1.3, t1: DURATION + 1, by: "zb", limb: "handR", on: "vb", point: "shoulderL", offset: [0, 0.02, 0.03], hand: "claw", fade: 0.4, lean: 0 },
    { kind: "hold", t0: TG + 0.2, t1: TD + 0.45, by: "vb", limb: "handR", on: "zb", point: "neck", offset: [-0.09, 0, 0.02], strut: 0.6, hand: "fist", fade: 0.5, fadeOut: 0.6, lean: 0 },
    { kind: "hold", t0: TG + 0.35, t1: TD + 0.45, by: "vb", limb: "handL", on: "zb", point: "shoulderR", offset: [0, -0.04, 0.03], strut: 0.72, hand: "flat", fade: 0.3, fadeOut: 0.6, lean: 0 },
    // on the floor: it snaps down at him from above (z_pin_bite); his forearm across its throat and the palm on its face hold it up …
    { kind: "bite", t0: TL - 0.35, t1: DURATION + 1, by: "zb", on: "vb", point: "neck", hands: false, crouch: 0, fade: 0.7 },
    { kind: "hold", t0: TD + 1.25, t1: TL, by: "vb", limb: "handR", on: "zb", point: "neck", offset: [-0.09, 0, 0.02], hand: "fist", fade: 0.45, fadeOut: 0.5, lean: 0 },
    { kind: "hold", t0: TD + 1.25, t1: TL, by: "vb", limb: "handL", on: "zb", point: "head", hand: "flat", fade: 0.45, fadeOut: 0.5, lean: 0 },
    // … until his arms give out (TL): the face drops onto his neck — the bite lands; his hands still push weakly at its shoulders
    { kind: "hold", t0: TL - 0.3, t1: DURATION + 1, by: "vb", limb: "handL", on: "zb", point: "shoulderR", hand: "flat", fade: 0.6, lean: 0 },
    { kind: "hold", t0: TL - 0.3, t1: DURATION + 1, by: "vb", limb: "handR", on: "zb", point: "shoulderL", hand: "flat", fade: 0.6, lean: 0 },
  );
}

// --- C) a raised arm, bitten  (x 16)
{
  const X = 16, TG = 1.3, TR = 5.6;
  motion("vc", X, 0, R, [
    { t0: 0, clip: "idle_alert" },
    { t0: TG - 0.25, clip: "arm_guard_bitten", fade: 0.25 },
    { t0: TR, clip: "bitten_recoil_arm", fade: 0.12 },
    { t0: TR + 1.25, clip: "bitten_hold_arm", fade: 0.15 },
  ], { look: [{ t0: 0.2, t1: TG, target: head("zc"), weight: 0.7 }, { t0: TR + 1.2, t1: DURATION, target: head("zc"), weight: 0.6, fade: 0.5 }] });
  motion("zc", X + 2.4, 0, -R, [
    { t0: 0, clip: "z_idle" },
    { t0: 0.1, clip: "z_chase", to: { actor: "vc", gap: 0.86 }, arrive: TG, fade: 0.35 },
    { t0: TG, clip: "z_grab_front", to: { actor: "vc", gap: 0.8 }, fade: 0.14 },
    { t0: TG + 0.6, clip: "z_arm_bite", fade: 0.25 },
    // the arm torn out of its claws: it lurches after him
    { t0: TR + 0.15, clip: "z_idle", fade: 0.3 },
    { t0: TR + 0.8, clip: "z_shamble", to: { actor: "vc", gap: 1.15 }, arrive: TR + 3.4, fade: 0.4 },
  ]);
  contacts.push(
    // the face goes for the forearm held up between them, the claws on his wrist and elbow
    { kind: "bite", t0: TG + 0.3, t1: TR + 0.08, by: "zc", on: "vc", point: "elbowL", hands: [{ point: "handL" }, { point: "elbowL" }], handsFrom: TG + 0.35, fade: 0.3, fadeOut: 0.1 },
    // his other hand shoves its head back (a strut: the face stays ON the arm, not through it)
    { kind: "hold", t0: TG + 0.25, t1: TR + 0.2, by: "vc", limb: "handR", on: "zc", point: "head", offset: [0.06, 0.08, 0.1], strut: 0.92, hand: "flat", fade: 0.3, fadeOut: 0.12, lean: 0 },
  );
}

// --- D) from behind, a rescue kill  (x 24: the living walks away along +x, the dead runs up behind him)
{
  const X = 24, TG = 2.3, TK = 6.4;
  motion("vd", X, 0, R, [
    { t0: 0, clip: "walk", to: [X + 1.6, 0], arrive: TG + 0.15, fade: 0.2 },
    { t0: TG + 0.05, clip: "back_grabbed", fade: 0.22 },
    { t0: TK + 0.1, clip: "bitten_lurch_neck", fade: 0.14 },
    { t0: TK + 1.3, clip: "bitten_hold_neck", fade: 0.15 },
  ]);
  motion("zd", X - 3.2, 0, R, [
    { t0: 0, clip: "z_idle" },
    { t0: 0.2, clip: "z_chase", to: { actor: "vd", gap: 0.78 }, arrive: TG - 0.3, fade: 0.3 },
    { t0: TG - 0.3, clip: "z_grab_back", to: { actor: "vd", gap: 0.42 }, fade: 0.12 },
    { t0: TG - 0.3 + dur("z_grab_back"), clip: "z_back_bite", fade: 0.15 },
  ]);
  motion("hd", X + 1.0, -2.6, 0, [{ t0: 0, clip: "idle_alert" }], { look: [{ t0: TG, t1: TK + 0.4, target: head("zd"), weight: 0.7, fade: 0.4 }] });
  contacts.push(
    { kind: "bite", t0: TG + 0.2, t1: DURATION, by: "zd", on: "vd", point: "shoulderR", hands: false, fade: 0.35 },
    // its arms locked round his chest, its claws on his front; his hands prying at its wrists
    { kind: "hold", t0: TG + 0.05, t1: DURATION, by: "zd", limb: "handL", on: "vd", point: "chest", offset: [0.1, -0.02, 0.1], hand: "claw", fade: 0.2, lean: 0 },
    { kind: "hold", t0: TG + 0.05, t1: DURATION, by: "zd", limb: "handR", on: "vd", point: "chest", offset: [-0.1, -0.02, 0.1], hand: "claw", fade: 0.2, lean: 0 },
    { kind: "hold", t0: TG + 0.3, t1: TK + 0.05, by: "vd", limb: "handL", on: "zd", point: "handL", hand: "grip", fade: 0.3, fadeOut: 0.3, lean: 0 },
    { kind: "hold", t0: TG + 0.3, t1: TK + 0.05, by: "vd", limb: "handR", on: "zd", point: "handR", hand: "grip", fade: 0.3, fadeOut: 0.3, lean: 0 },
    // the rescue: a bat to the head — it drops, the bite and the holds end with it
    { kind: "attack", t: TK, by: "hd", on: "zd", move: "bat_side", point: "head", result: "kill" },
  );
}

// --- E) turning on screen  (x 32: three in a row facing the camera side, +z)
{
  const X = 32;
  motion("ts", X, 0, 0, [
    { t0: 0, clip: "idle_alert" },
    { t0: 1.0, clip: "turn_slow", fade: 0.4 },
    // (turn_slow goes on into z_idle by itself)
    { t0: 1.0 + dur("turn_slow") + 1.2, clip: "z_shamble", to: [X, 1.4], arrive: DURATION, fade: 0.4 },
  ]);
  motion("tf", X + 1.6, 0, 0, [
    { t0: 0, clip: "idle_alert" },
    { t0: 2.0, clip: "turn_fast", fade: 0.25 },
    { t0: 2.0 + dur("turn_fast") + 1.0, clip: "z_shamble", to: [X + 1.6, 2.0], arrive: DURATION, fade: 0.6 },
  ]);
  motion("tw", X + 3.4, -0.4, 0, [
    { t0: 0, clip: "lie_back" },
    { t0: 2.5, clip: "turn_wake", fade: 0.3 },
    { t0: 2.5 + dur("turn_wake") + 1.2, clip: "z_shamble", to: [X + 3.4, 1.8], arrive: DURATION, fade: 0.4 },
  ]);
}

const cam = (t0, t1, pos0, look0, pos1 = pos0, look1 = look0, fov = 38) => ({ t0, t1, fov, pos0, pos1, look0, look1, ease: "smoothstep" });
const scene = {
  title: "H3 bites on the living + turning on screen",
  duration: DURATION,
  capsuleRadius: 0.2,
  audio: {},
  camera: {
    fov: 38,
    shots: [
      cam(0, 2.4, [1.6, 1.5, 4.6], [1.0, 1.0, 0], [1.4, 1.4, 4.0], [0.6, 1.0, 0]),
      cam(2.4, 4.0, [33.9, 1.6, 5.6], [33.9, 0.8, 0], [33.9, 1.55, 5.2], [33.9, 0.8, 0]),
      cam(4.0, 5.4, [17.0, 1.5, 4.2], [16.4, 1.1, 0], [16.9, 1.45, 3.8], [16.4, 1.1, 0]),
      cam(5.4, 6.9, [24.6, 1.6, 4.6], [24.6, 1.0, -0.6], [24.5, 1.55, 4.3], [24.5, 1.0, -0.6]),
      cam(6.9, 8.2, [0.6, 1.4, 3.6], [0.35, 1.05, 0], [0.5, 1.4, 3.3], [0.3, 1.05, 0]),
      cam(8.2, 11.0, [8.7, 2.0, 4.0], [8.3, 0.35, 0], [8.5, 1.8, 3.6], [8.1, 0.3, 0]),
      cam(11.0, DURATION, [33.9, 1.7, 6.4], [33.9, 0.8, 0], [33.9, 1.6, 6.0], [33.9, 0.8, 0.4]),
    ],
  },
  actors,
  contacts,
};
const h = (i, n) => {
  const x = Math.sin((i + 1) * n) * 43758.5453;
  return x - Math.floor(x);
};
const orbs = [];
for (let i = 0; i < 40; i++) {
  const teal = i % 5 === 3;
  orbs.push({ type: "glow_orb", pos: [-8 + h(i, 12.9898) * 52, 2.4 + h(i, 78.233) * 3.2, -9 - h(i, 39.425) * 8], r: 0.08 + h(i, 4.1) * 0.12, color: teal ? "#6fc7ff" : "#ffae55", power: teal ? 3.2 : 4.2 });
}
const world = {
  name: "H3 bites on the living (night lot, cine look)",
  background: "#070b12",
  fog: { color: "#0a111c", density: 0.03 },
  look: { mode: "cine", tone: "aces", exposure: 1.08, env: 0.16, ao: { radius: 0.35, intensity: 1 }, bloom: { strength: 0.3, radius: 0.6, threshold: 1.12 }, dof: null, vignette: 0.35 },
  textures: { floorConcrete: { file: "common/floor_concrete.jpg", repeatX: 1, repeatY: 1 }, wallHall: { file: "common/wall_corridor.jpg", repeatX: 1, repeatY: 1 } },
  lights: [
    { type: "hemisphere", sky: "#6a84b4", ground: "#1b1f2a", intensity: 0.62 },
    { id: "key", type: "directional", color: "#ffe9d2", intensity: 1.9, pos: [24, 11, 13], target: [16, 0.9, 0], castShadow: true, shadowSize: 4096, shadowRadius: 4, bounds: [-30, 30, 14, -14], far: 50 },
    { id: "rimCool", type: "directional", color: "#7fa6ff", intensity: 2.6, pos: [12, 4.2, -3], target: [16, 1, 0.5] },
  ],
  fx: {},
  prefabs: [
    { type: "floor_plane", pos: [16, 0, 0], size: [100, 60], tex: "floorConcrete", repeat: [24, 14], color: "#566070" },
    { type: "wall_box", pos: [16, 5, -18], size: [100, 10, 0.2], tex: "wallHall", repeat: [14, 2] },
    ...orbs,
  ],
};

ensureDir(OUT);
const write = (name, data) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(data, null, 1) + "\n", "utf8");
write("world.json", world);
write("cast.json", cast);
write("scene.json", scene);
console.log(`[H3 BITE LIVING] wrote ${OUT} (${DURATION}s, ${Object.keys(cast.actors).length} actors, ${contacts.length} contacts)`);

// --- probe: the bites (face to the prey's skin), the holds (hand to the spot), the turn look times
if (process.argv.includes("--probe")) {
  const tracks = compileSceneTracks(JSON.parse(JSON.stringify(scene)), Object.entries(cast.actors), (id, cfg) => dimsForRig(cfg.rig ?? cast.rig, cfg));
  const POINT_R = { neck: "limbR", shoulderL: "limbR", shoulderR: "limbR", elbowL: "limbR", elbowR: "limbR", head: "headR", chest: "chestR", handL: "handR", handR: "handR" };
  const KEY = { neck: "neckP", shoulderL: "shLP", shoulderR: "shRP", elbowL: "elLP", elbowR: "elRP", head: "headP", chest: "chestP", handL: "haLP", handR: "haRP" };
  const J = (id, t) => worldJoints(tracks.get(id), evalTrack(tracks.get(id), t));
  for (const c of scene.contacts.filter((c) => c.kind === "bite")) {
    const by = tracks.get(c.by), Db = by.dims, Dp = tracks.get(c.on).dims;
    const gaps = [];
    for (let t = c.t0 + 0.4; t < Math.min(c.t1, DURATION) - 0.05; t += 1 / 30) {
      const res = evalTrack(by, t);
      if (!res.biting || res.biting.w < 0.98) continue;
      const W = worldJoints(by, res), P = J(c.on, t);
      const face = W.headP.distanceTo(P[KEY[c.point]]) - Db.headR * Db.scale - Dp[POINT_R[c.point]] * Dp.scale;
      gaps.push({ t, g: face });
    }
    if (!gaps.length) { console.log(`bite ${c.by} -> ${c.on}.${c.point}: never fully on`); continue; }
    const min = gaps.reduce((a, b) => (b.g < a.g ? b : a)), max = gaps.reduce((a, b) => (b.g > a.g ? b : a));
    const mean = gaps.reduce((s, x) => s + x.g, 0) / gaps.length;
    console.log(`bite ${c.by} -> ${c.on}.${c.point} ${c.t0.toFixed(1)}-${Math.min(c.t1, DURATION).toFixed(1)}s: face to skin mean ${(mean * 1000).toFixed(0)} mm · min ${(min.g * 1000).toFixed(0)} @${min.t.toFixed(2)} · max ${(max.g * 1000).toFixed(0)} @${max.t.toFixed(2)}`);
  }
  for (const id of ["ts", "tf", "tw"]) {
    const ev = trackEvents(tracks.get(id)).filter((e) => e.name.startsWith("turn_"));
    console.log(`turn ${id}: ${ev.map((e) => `${e.name} ${e.t.toFixed(2)}s`).join(" · ")}`);
  }
}
