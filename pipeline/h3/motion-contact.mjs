// Writes the H3 contact test stage `episodes/_h3_contact_test/`: two bodies that really touch (motion core "reach").
//   1) grab + shove: the dead runs, lunges, both hands land on the living's shoulders and stay there; the living gets
//      both palms on its chest and shoves it off — it goes down
//   2) a bat: left hand on the handle with the right, an overhead blow that lands on the head — it drops
//   3) support: a wounded walker with an arm over the helper's shoulders, the helper's arm round its waist, both walk
//   4) the one on the ground: a person falls, the dead runs in and goes for the nearest part of the body (the legs)
//   node pipeline/h3/motion-contact.mjs     then build + render like any stage
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, ensureDir } from "../lib/common.mjs";

const ENGINE = path.join(ROOT, "channel", "h3", "engine");
const imp = (f) => import(pathToFileURL(path.join(ENGINE, f)).href);
const { getClip } = await imp("clips/index.js");
const { dimsForRig } = await imp("motion-ik.js");
const { compileTrack, trackEvents } = await imp("motion-track.js");

const OUT = path.join(ROOT, "episodes", "_h3_contact_test");
const R = Math.PI / 2;
const DURATION = 27.5;
const CUT = [7.4, 13.4, 20.5];

const cast = {
  rig: "d",
  actors: {
    hero: { height: 1, hoodie: "#3a3e47", trousers: "#1c1e23", shoes: "#5d4737", cap: "#1d1f25", backpack: "#4b4737", expr: "focused" },
    zg: { zombie: true, height: 1, shirt: "#8f8676", trousers: "#2d3548", shoes: "#4e3c2f", expr: "dead_snarl" },
    batter: { height: 1.03, shirt: "#324c64", vest: "#1e242a", hair: "swept_crop", hairColor: "#282320", trousers: "#1c2530", shoes: "#22262b", melee: "bat", expr: "grim" },
    zb: { zombie: true, height: 1, coat: "#4d5257", hair: "messy_zombie", hairColor: "#282c26", trousers: "#2f3238", shoes: "#3a3530", expr: "dead_snarl" },
    wounded: { height: 0.98, coat: "#4a4038", trousers: "#1c1e23", shoes: "#3b2f27", hair: "crop", hairColor: "#2a2422", expr: "sad" },
    helper: { height: 1.02, shirt: "#c7d3d8", hair: "crop", hairColor: "#6a6e73", trousers: "#262b33", shoes: "#22262b", expr: "focused" },
    fallen: { height: 0.99, hoodie: "#5a4a3c", trousers: "#1c1e23", shoes: "#3b2f27", expr: "calm" },
    zd: { zombie: true, height: 1, shirt: "#725056", hair: "curly_bun", hairColor: "#1d1714", trousers: "#2d3548", shoes: "#4e3c2f", expr: "dead_snarl" },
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
    ...orbs,
  ],
};

const speedOf = (clipName, id) => {
  const c = getClip(clipName);
  const D = dimsForRig(cast.rig, cast.actors[id]);
  return (c.stride / c.dur) * D.k * D.scale;
};
const cam = (t0, t1, pos0, look0, pos1 = pos0, look1 = look0, fov = 40) => ({ t0, t1, fov, pos0, pos1, look0, look1, ease: "smoothstep" });

// --- 1) the clinch: it leaps at him, he holds it off by the arms, it keeps surging in, he shoves it off
const T1 = { run: 0.6, lunge: 1.9, grab: 2.62, shove: 4.7 };
const hero = {
  motion: {
    start: { pos: [0, 0.5], yaw: R },
    segs: [
      { t0: 0, clip: "idle_alert" },
      { t0: 2.2, clip: "scared_mocap", yaw: R, offset: 0.5, fade: 0.25 },
      // it is on him: braced, leaning away from the teeth, both arms between them
      { t0: T1.grab + 0.1, clip: "hold_off", yaw: R, fade: 0.3 },
      // (the shove itself is an `attack` contact below: it brings its own clip and the return to a stance)
    ],
    look: [{ t0: 0.8, t1: 7.4, target: { actor: "zg", y: 1.35 }, weight: 0.7, fade: 0.4 }],
    hits: [{ t: T1.grab + 0.08, fromActor: "zg", strength: 0.9 }],
  },
  exprTracks: [{ t0: 2.2, t1: T1.shove - 0.25, expr: "panic" }, { t0: T1.shove - 0.25, t1: T1.shove + 0.6, expr: "shout" }, { t0: T1.shove + 0.6, t1: DURATION, expr: "grim" }],
};
const zg = {
  motion: {
    start: { pos: [4.4, 0.5], yaw: -R },
    segs: [
      { t0: 0, clip: "z_idle" },
      { t0: T1.run, clip: "z_run", to: [2.2, 0.5], fade: 0.35 },
      // the leap ends at arm's length of the prey, wherever the prey stands by then
      { t0: T1.lunge, clip: "z_lunge_bite", to: { actor: "hero", gap: 0.98 }, fade: 0.14 },
      // held off, it does not stand still: it surges in again and again
      { t0: T1.grab + 0.3, clip: "z_grapple", fade: 0.3 },
    ],
  },
};

// --- 2) the bat: two blows, chained — a flat swing into the body (it staggers), then down onto the head (it drops)
const T2 = { body: 9.6, head: 10.25 };
const shambleV = speedOf("z_shamble", "zb");
const batter = {
  motion: {
    start: { pos: [10, 0.5], yaw: R },
    segs: [{ t0: 0, clip: "idle_alert" }],
    // (the ready stance and the second hand on the handle come from the cast's `melee: "bat"`)
    look: [{ t0: 7.4, t1: T2.head + 0.3, target: { actor: "zb", y: 1.4 }, weight: 0.6, fade: 0.4 }],
  },
};
const zbArrive = 11.2;
const zb = {
  motion: {
    start: { pos: [10 + 0.55 + shambleV * (zbArrive - 5.6 - 0.5), 0.5], yaw: -R },
    segs: [
      { t0: 0, clip: "z_idle" },
      // it comes on and does not stop: the blows meet it on the way (`t: "meet"`)
      { t0: 5.6, clip: "z_shamble", to: { actor: "batter", gap: 0.55, at: 5.6 }, arrive: zbArrive, through: true, fade: 0.4 },
    ],
  },
};

// --- 3) support
const T3 = { set: 13.9, go: 14.7, stop: 19.9 };
const supV = speedOf("hurt_stomach_mocap", "wounded");
const supX0 = 20, supX1 = 20 + supV * (T3.stop - T3.go - 1.4);
const wounded = {
  motion: {
    start: { pos: [supX0, 0.3], yaw: R },
    segs: [
      { t0: 0, clip: "idle_alert" },
      { t0: T3.go, clip: "hurt_stomach_mocap", to: [supX1, 0.3], fade: 0.5 },
      { t0: T3.stop, clip: "idle_alert", yaw: R, fade: 0.5 },
    ],
  },
};
const helper = {
  motion: {
    // on the wounded one's left (its left is -z when it faces +x), half a step behind
    start: { pos: [supX0 - 0.06, -0.33], yaw: R },
    segs: [
      { t0: 0, clip: "idle_alert" },
      { t0: T3.go, clip: "walk", to: [supX1 - 0.06, -0.33], fade: 0.5 },
      { t0: T3.stop, clip: "idle_alert", yaw: R, fade: 0.5 },
    ],
    look: [{ t0: T3.set, t1: DURATION, target: { actor: "wounded", y: 1.5 }, weight: 0.45, fade: 0.5 }],
  },
};

// --- 4) the one on the ground
const T4 = { scare: 20.9, fall: 21.7, run: 21.9, lunge: 23.2, kick: 23.75, again: 25.5 };
const fallen = {
  motion: {
    start: { pos: [30.0, 0.5], yaw: R },
    segs: [
      { t0: 0, clip: "idle_alert" },
      { t0: T4.scare, clip: "scared_mocap", yaw: R, offset: 0.5, fade: 0.25 },
      { t0: T4.fall, clip: "rug_fall_mocap", yaw: R, fade: 0.3, match: 0.3 },
      // it does not lie still: up on the elbows, kicking at the thing and pushing itself away from it
      { t0: T4.kick, clip: "ground_kick_back", by: [-0.75, 0], arrive: DURATION + 0.4, yaw: R, fade: 0.55 },
    ],
    look: [{ t0: T4.scare, t1: DURATION, target: { actor: "zd", y: 1.0 }, weight: 0.7, fade: 0.3 }],
  },
  exprTracks: [{ t0: T4.scare, t1: DURATION, expr: "panic" }],
};
const zd = {
  motion: {
    start: { pos: [35.2, 0.5], yaw: -R },
    segs: [
      { t0: 0, clip: "z_idle" },
      { t0: T4.run, clip: "z_run", to: [32.6, 0.5], fade: 0.35 },
      { t0: T4.lunge, clip: "z_lunge_bite", to: [31.15, 0.5], fade: 0.14 },
      // the prey kicks and pushes itself away: it throws itself at it again
      { t0: T4.again, clip: "z_lunge_bite", to: [30.5, 0.5], fade: 0.22 },
    ],
  },
};
// the kicks of the one on the ground: every time a leg shoots out, the sole lands on the dead one's shoulder / chest
// (only the kicks that can reach it: the others are kicks in the air)
const { rootAt } = await imp("motion-track.js");
const trF = compileTrack(fallen.motion, { id: "fallen", dims: dimsForRig(cast.rig, cast.actors.fallen), duration: DURATION });
const trZ = compileTrack(zd.motion, { id: "zd", zombie: true, dims: dimsForRig(cast.rig, cast.actors.zd), duration: DURATION });
const kicks = trackEvents(trF).filter((e) => e.name.startsWith("kick_") && e.t > T4.kick + 0.5 && e.t < DURATION - 0.2 && Math.abs(rootAt(trZ, e.t).x - rootAt(trF, e.t).x) < 1.0);

const scene = {
  title: "H3 contact test",
  duration: DURATION,
  capsuleRadius: 0.2,
  audio: {},
  camera: {
    fov: 40,
    shots: [
      cam(0, CUT[0], [1.9, 1.25, 5.9], [1.9, 0.9, 0.5], [1.4, 1.2, 5.0], [1.4, 0.95, 0.5]),
      cam(CUT[0], CUT[1], [11.2, 1.25, 5.8], [11.2, 0.9, 0.5], [11.0, 1.2, 5.2], [11.0, 0.9, 0.5]),
      // from ahead of them, three-quarter front: side by side they would hide each other in a side view
      cam(CUT[1], CUT[2], [supX1 + 2.6, 1.45, 3.4], [supX0 + 0.6, 1.0, 0.05], [supX1 + 3.0, 1.35, 3.0], [supX1 - 0.3, 1.0, 0.05]),
      cam(CUT[2], DURATION, [31.2, 1.15, 5.6], [31.2, 0.55, 0.5], [30.9, 0.95, 4.8], [30.9, 0.45, 0.5]),
    ],
  },
  actors: { hero, zg, batter, zb, wounded, helper, fallen, zd },
  // two bodies that touch: the motion core turns these into reaches (and hits)
  contacts: [
    // the dead's hands on the living's shoulders (its left hand meets the other's right shoulder: they face each other)
    // the dead lunge to BITE: from the leap on, its face goes for the living one's face, its hands for the shoulders
    { kind: "bite", t0: T1.lunge + 0.3, t1: T1.shove - 0.02, handsFrom: T1.lunge + 0.62, handsUntil: T1.shove - 0.36, by: "zg", on: "hero", point: "head", fade: 0.3, fadeOut: 0.14 },
    // the living: both palms against the head that snaps at him, arms nearly straight — they are struts, the head
    // cannot come closer than they let it: its face strains at his and does not get there — then the shove
    // (the hold ends with the shove: the palms let go as the body flies off — they do not chase it)
    { kind: "hold", t0: T1.grab + 0.35, t1: T1.shove - 0.2, by: "hero", limb: "handL", on: "zg", point: "head", offset: [-0.12, -0.06, 0], strut: true, fade: 0.3, fadeOut: 0.16, hand: "flat" },
    { kind: "hold", t0: T1.grab + 0.35, t1: T1.shove - 0.2, by: "hero", limb: "handR", on: "zg", point: "head", offset: [0.12, -0.06, 0], strut: true, fade: 0.3, fadeOut: 0.16, hand: "flat" },
    // the shove: both palms into the head that hangs at him (the chest behind it is out of reach) — a push, not a
    // blow: it goes down, it is not dead
    { kind: "attack", t: T1.shove, by: "hero", on: "zg", move: "shove", point: "head", result: "knockdown" },
    // the bat — the combat system does the rest (step into range, the end of the bat on the spot, the reaction):
    // a blow to the body only staggers / knocks down, the blow to the head kills
    { kind: "attack", t: "meet", from: CUT[0] + 1.2, by: "batter", on: "zb", move: "bat_side", point: "chest", result: "stagger", rate: 1.25, strength: 1.3 },
    { kind: "attack", t: "meet", dt: 0.6, by: "batter", on: "zb", move: "bat_overhead", point: "head", rate: 1.25 },
    // support: the wounded one's left arm over the helper's shoulders, the helper's right arm round its waist
    { kind: "hold", t0: T3.set, t1: CUT[2] + 0.5, by: "wounded", limb: "handL", on: "helper", point: "shoulderR", offset: [0.04, 0.05, -0.02], fade: 0.7, hand: "open", lean: 0 },
    { kind: "hold", t0: T3.set + 0.2, t1: CUT[2] + 0.5, by: "helper", limb: "handR", on: "wounded", point: "pelvis", offset: [0.1, 0.14, -0.06], fade: 0.7, hand: "open", lean: 0 },
    // 4) a body on the ground: the dead goes for the NEAREST part of it (here the legs), hands first, mouth after
    { kind: "bite", t0: T4.lunge + 0.35, t1: T4.again + 0.12, by: "zd", on: "fallen", point: "nearest", fade: 0.35, fadeOut: 0.25 },
    // (kicked off, it gathers itself and leaps again: the bite lets go for the leap and is back as it lands)
    { kind: "bite", t0: T4.again + 0.45, t1: DURATION + 1, handsFrom: T4.again + 0.62, by: "zd", on: "fallen", point: "nearest", fade: 0.3 },
    ...kicks.map((e, i) => ({ kind: "strike", t: e.t, by: "fallen", limb: e.name === "kick_L" ? "footL" : "footR", on: "zd", point: i % 2 ? "chest" : e.name === "kick_L" ? "shoulderR" : "shoulderL", strength: 0.45, lead: 0.14, hold: 0.05, lean: 0 })),
  ],
  shots: [],
};

ensureDir(OUT);
const write = (name, data) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(data, null, 1) + "\n", "utf8");
write("world.json", world);
write("cast.json", cast);
write("scene.json", scene);
console.log(`[H3 CONTACT TEST] wrote ${OUT} (${DURATION}s, ${Object.keys(cast.actors).length} actors, ${scene.contacts.length} contacts)`);
