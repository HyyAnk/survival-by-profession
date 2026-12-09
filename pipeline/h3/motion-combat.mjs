// Writes the H3 combat test stage `episodes/_h3_combat_test/`: the combat system on real scenes —
//   1) a bat against three of the dead (head kills, a body blow that staggers, a knockdown and the blow on the ground)
//   2) a machete against three   3) a knife against two; bare hands and feet against one (it gets up again)
//   4) the attacks of the dead on the living: claws, a dive at the legs, arms from behind, a pounce onto one who is down
//   node pipeline/h3/motion-combat.mjs     then build + render like any stage
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, ensureDir } from "../lib/common.mjs";

const ENGINE = path.join(ROOT, "channel", "h3", "engine");
const imp = (f) => import(pathToFileURL(path.join(ENGINE, f)).href);
const { getClip } = await imp("clips/index.js");
const { dimsForRig } = await imp("motion-ik.js");
const { compileTrack, trackEvents } = await imp("motion-track.js");

const OUT = path.join(ROOT, "episodes", "_h3_combat_test");
const R = Math.PI / 2;
const DURATION = 33.5;
const CUT = [8.6, 17.2, 25.4];

const cast = {
  rig: "d",
  actors: {
    fa: { height: 1.03, shirt: "#324c64", vest: "#1e242a", hair: "swept_crop", hairColor: "#282320", trousers: "#1c2530", shoes: "#22262b", melee: "bat", expr: "grim" },
    fb: { height: 1.0, hoodie: "#3a3e47", trousers: "#1c1e23", shoes: "#5d4737", cap: "#1d1f25", melee: "machete", expr: "grim" },
    fc: { height: 0.99, coat: "#4a4038", trousers: "#1c1e23", shoes: "#3b2f27", hair: "crop", hairColor: "#2a2422", melee: "knife", expr: "grim" },
    fk: { height: 1.02, shirt: "#c7d3d8", hair: "crop", hairColor: "#6a6e73", trousers: "#262b33", shoes: "#22262b", expr: "focused" },
    vd: { height: 1.0, hoodie: "#5a4a3c", trousers: "#1c1e23", shoes: "#3b2f27", backpack: "#4b4737", expr: "panic" },
    vf: { height: 0.99, shirt: "#6d7f5a", trousers: "#262b33", shoes: "#3b2f27", hair: "crop", hairColor: "#3a2c22", expr: "panic" },
    ...Object.fromEntries(["za1", "za2", "za3", "zb1", "zb2", "zb3", "zc1", "zc2", "zk1", "zd1", "zd2", "zd3"].map((id, i) => [id, {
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
// The scenes: every blow is ONE `attack` line, most of them `move: "auto"` — the combat system picks the blow (of the
// attacker's weapon, at the height of the target, never the kind it struck before), steps into range, lands it and
// chooses the reaction (a weapon to the head kills, a blow to the body staggers / knocks down; the fall follows the blow).
// ---------------------------------------------------------------------------
const actors = {};
const contacts = [];
// a blow lands the moment the two are in range (`t: "meet"`): nobody stops and waits to be hit
const hit = (by, on, o = {}) => contacts.push({ kind: "attack", t: "meet", by, on, move: "auto", ...o });
const fighter = (id, x, extra = {}) => (actors[id] = { motion: { start: { pos: [x, 0.5], yaw: R }, segs: [{ t0: 0, clip: "idle_alert" }], ...extra } });
// one of the dead: waits, then at t0 it comes at `target` at the natural speed of its gait — and does not stop until
// something stops it (it would run right into its prey)
const dead = (id, x, target, t0, gait = "z_run", z = 0.5, gap = 0.55) => {
  const tx = actors[target].motion.start.pos[0];
  const arrive = t0 + (Math.abs(x - tx) - gap) / speedOf(gait, id) + 0.5;
  actors[id] = { motion: { start: { pos: [x, z], yaw: x > tx ? -R : R }, segs: [{ t0: 0, clip: "z_idle" }, { t0, clip: gait, to: { actor: target, gap, at: t0 }, arrive, through: true, fade: 0.35 }, { t0: arrive, clip: "z_grapple", fade: 0.3 }] } };
};

// --- 1) the bat: three of them, one after the other
fighter("fa", 0);
dead("za1", 5.2, "fa", 0.8, "z_run", 0.2);
dead("za2", 7.6, "fa", 1.3, "z_run", 0.8);
dead("za3", 10.2, "fa", 2.3, "z_run", 0.5);
hit("fa", "za1");
hit("fa", "za2", { point: "chest", result: "stagger", strength: 1.3 });
hit("fa", "za2");
hit("fa", "za3", { point: "chest", result: "knockdown" });
hit("fa", "za3", { dt: 0.9 }); // it lies on its back: he does not wait for it to get up — he goes to it, and the picker takes the blow for a target on the ground

// --- 2) the machete
fighter("fb", 12);
dead("zb1", 17.0, "fb", 8.9, "z_run", 0.15);
dead("zb2", 19.4, "fb", 9.5, "z_run", 0.85);
dead("zb3", 22.0, "fb", 10.4, "z_run", 0.5);
hit("fb", "zb1");
hit("fb", "zb2", { point: "chest", result: "stagger", strength: 1.2 });
hit("fb", "zb2");
hit("fb", "zb3");

// --- 3) the knife, and bare feet and hands
fighter("fc", 24);
dead("zc1", 28.4, "fc", 17.4, "z_run", 0.25);
dead("zc2", 30.6, "fc", 18.0, "z_run", 0.8);
hit("fc", "zc1");
hit("fc", "zc2", { point: "chest", result: "stagger", strength: 1.1 });
hit("fc", "zc2");
// (bare hands and feet do not kill the dead: they keep it off — it goes down, gets up and comes again)
actors.fk = { motion: { start: { pos: [26.3, -1.3], yaw: R }, segs: [{ t0: 0, clip: "idle_alert" }] } };
dead("zk1", 30.2, "fk", 14.6, "z_shamble", -1.3);
hit("fk", "zk1", { point: "chest", result: "knockdown" });
hit("fk", "zk1", { point: "chest", dt: 3.9 });
hit("fk", "zk1", { point: "chest", result: "knockdown" });

// --- 4) the dead attack: they run in and strike in one go — claws, a dive at the legs, arms from behind, a pounce
actors.vd = {
  motion: {
    start: { pos: [36, 0.5], yaw: R },
    segs: [{ t0: 0, clip: "idle_alert" }, { t0: 26.0, clip: "hold_off", yaw: R, fade: 0.3 }],
    look: [{ t0: 25.4, t1: 29.2, target: { actor: "zd1", y: 1.3 }, weight: 0.7, fade: 0.3 }],
  },
  exprTracks: [{ t0: 25.4, t1: DURATION, expr: "panic" }],
};
dead("zd1", 40.2, "vd", 25.4, "z_run");
dead("zd2", 32.6, "vd", 23.4, "z_shamble");
hit("zd1", "vd", { strength: 0.9 });
hit("zd1", "vd", { point: "chest", strength: 0.9, dt: 0.7 });
hit("zd1", "vd", { point: "kneeL", strength: 0.7, dt: 0.7 });
hit("zd2", "vd", { move: "z_grab_back", point: "shoulderL", strength: 0.8, after: false, id: "grab" });
contacts.push({ kind: "bite", t0: "@grab+0.1", t1: DURATION + 1, by: "zd2", on: "vd", point: "head", hands: ["shoulderL", "shoulderR"], fade: 0.3 });
// one who fell earlier, and the third of the dead finds it
actors.vf = {
  motion: {
    start: { pos: [38.6, -1.6], yaw: R },
    segs: [{ t0: 0, clip: "idle_alert" }, { t0: 25.6, clip: "rug_fall_mocap", yaw: R, fade: 0.3, match: 0.3 }, { t0: 28.4, clip: "ground_kick_back", by: [-0.4, 0], arrive: DURATION + 0.4, yaw: R, fade: 0.5 }],
  },
  exprTracks: [{ t0: 25.6, t1: DURATION, expr: "panic" }],
};
dead("zd3", 42.6, "vf", 23.6, "z_shamble", -1.6, 0.9);
hit("zd3", "vf", { move: "z_pounce_floor", point: "kneeL", strength: 0.5, after: false, id: "pounce", from: 27.6 });
contacts.push({ kind: "bite", t0: "@pounce+0.1", t1: DURATION + 1, by: "zd3", on: "vf", point: "nearest", fade: 0.3 });

const scene = {
  title: "H3 combat test",
  duration: DURATION,
  capsuleRadius: 0.2,
  audio: {},
  camera: {
    fov: 40,
    shots: [
      cam(0, CUT[0], [1.6, 1.3, 6.6], [1.6, 0.9, 0.5], [1.2, 1.2, 6.0], [1.2, 0.9, 0.5]),
      cam(CUT[0], CUT[1], [13.6, 1.3, 6.6], [13.6, 0.9, 0.5], [13.2, 1.2, 6.0], [13.2, 0.9, 0.5]),
      cam(CUT[1], CUT[2], [26.2, 1.5, 6.4], [26.2, 0.9, -0.3], [26.0, 1.4, 5.8], [26.0, 0.9, -0.3]),
      cam(CUT[2], DURATION, [37.6, 1.6, 6.2], [37.6, 0.8, -0.4], [37.4, 1.4, 5.6], [37.4, 0.8, -0.4]),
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
console.log(`[H3 COMBAT TEST] wrote ${OUT} (${DURATION}s, ${Object.keys(cast.actors).length} actors, ${contacts.length} contacts)`);
