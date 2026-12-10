// Writes the H3 wave-2 stage `episodes/_h3_wave2_move/`: fire on the move and cover (moves roadmap rows 21, 23).
//   A) WALK + AIM       a gunner walks at the dead, aiming, and fires (two head shots), then jogs on, still aiming, and fires
//   B) BACK OFF + FIRE  two of the dead come on at a chase; the gunner backs off facing them (`face` -> the step back) and fires
//   C) STRAFE           side-steps left along a line of four dead while keeping his aim, then back right on a diagonal
//   D) COVER            runs low to a crate, brakes into the crouch, pops up and fires twice, ducks under a raider's rounds
//                       (flinch), rolls to the next cover
//   node pipeline/h3/motion-wave2-move.mjs     then motion-check (no render needed)
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, ensureDir } from "../lib/common.mjs";

const ENGINE = path.join(ROOT, "channel", "h3", "engine");
const imp = (f) => import(pathToFileURL(path.join(ENGINE, f)).href);
const { getClip } = await imp("clips/index.js");
const { dimsForRig } = await imp("motion-ik.js");
const { compileSceneTracks, evalTrack, worldJoints } = await imp("motion-track.js");

const OUT = path.join(ROOT, "episodes", "_h3_wave2_move");
const R = Math.PI / 2;
const DURATION = 42;
const PATCH = 30;
const CUTS = [8.5, 17, 27];

const LOOKS = [{ shirt: "#8f8676" }, { coat: "#4d5257", hair: "messy_zombie", hairColor: "#282c26" }, { shirt: "#725056", hair: "curly_bun", hairColor: "#1d1714" }, { shirt: "#5f6b52" }, { hoodie: "#57504a" }];
const zombieLook = (i) => ({ zombie: true, height: 0.98 + (i % 3) * 0.02, expr: "dead_snarl", trousers: ["#2d3548", "#2f3238", "#3a3530"][i % 3], shoes: "#4e3c2f", ...LOOKS[i % LOOKS.length] });
const DEAD = ["a1", "a2", "a3", "b1", "b2", "c1", "c2", "c3", "c4", "d1", "d2"];
const GUNNER = { w1: [0, 0], w2: [PATCH, 0], w3: [2 * PATCH, 2], w4: [3 * PATCH, 0] };
const cast = {
  rig: "d",
  actors: {
    ...Object.fromEntries(Object.keys(GUNNER).map((id) => [id, { height: 1.02, shirt: "#2b4257", trousers: "#1c2530", shoes: "#22262b", helmet: "#1d2329", longGun: true, expr: "focused" }])),
    // a raider far off behind the dead of take D: only his rounds matter (they make the gunner duck)
    e1: { height: 1, hoodie: "#4a3a30", trousers: "#23261f", shoes: "#22262b", cap: "#1d1f25", pistol: true, expr: "grim" },
    ...Object.fromEntries(DEAD.map((id, i) => [id, zombieLook(i)])),
  },
};

const actors = {};
const contacts = [];
const shots = [];
const aims = Object.fromEntries(Object.keys(GUNNER).map((id) => [id, []]));
const P = (who, dx, dz) => [GUNNER[who][0] + dx, GUNNER[who][1] + dz];

/** One of the dead: idle, then from t0 at `pace` toward the gunner (or to a point). */
const dead = (id, pos, t0, pace, to) => {
  actors[id] = { motion: { start: { pos, yaw: -R }, segs: [{ t0: 0, clip: "z_idle" }, { t0, pace, to, through: pace === "z_chase", fade: 0.35 }] } };
};
// (back-to-back windows run into each other in the engine — the gun swings to the next target, it never drops between them)
/** A round at t from `who` into `id`'s head (the aim holds that body from `from`, then lets go over `fadeOut` s after the
 * round — a slow 0.4 s back to the carry); the engine drops it (ballistics). */
const fire = (t, who, id, from = t - 0.55, zone = "head", fadeOut = 0.4) => {
  shots.push({ t, actor: who, on: id, zone });
  aims[who].push({ t0: from, t1: t + 0.04 + fadeOut, target: { actor: id, y: 1.45 }, fade: Math.min(0.4, t - from), fadeOut });
  contacts.push({ kind: "fall", t: t + 0.03, actor: id, cause: "shot", zone, from: { actor: who } });
};

// --- A) walk while aiming, fire; jog on, still aiming, fire
dead("a1", P("w1", 11, 0.5), 0, "z_wander", P("w1", 4, 0.5));
dead("a2", P("w1", 15, -0.9), 1.2, "z_chase", { actor: "w1", gap: 0.9, at: 1.2 });
dead("a3", P("w1", 21, 0.7), 4.6, "z_chase", { actor: "w1", gap: 0.9, at: 4.6 });
actors.w1 = { motion: {
  start: { pos: GUNNER.w1, yaw: R },
  segs: [{ t0: 0, clip: "idle_alert" }, { t0: 0.6, pace: "walk", to: P("w1", 5, 0), fade: 0.4 }, { t0: 4.9, pace: "jog", to: P("w1", 10.5, 0.2), fade: 0.4 }, { t0: 7.6, clip: "idle_alert", fade: 0.45 }],
  upper: [{ t0: 0.3, clip: "longgun_raise", fade: 0.1 }, { t0: 0.78, clip: "longgun_aim", fade: 0.08 }],
} };
fire(2.7, "w1", "a1", 0.9);
fire(4.3, "w1", "a2", 3.0);
fire(6.8, "w1", "a3", 4.6);

// --- B) backing off while firing at two that come on: `face` the threat + `to` behind -> the step back
dead("b1", P("w2", 9, 0.6), 8.6, "z_chase", { actor: "w2", gap: 0.9, at: 8.6 });
dead("b2", P("w2", 10.5, -0.7), 8.9, "z_chase", { actor: "w2", gap: 0.9, at: 8.9 });
actors.w2 = { motion: {
  start: { pos: GUNNER.w2, yaw: R },
  segs: [{ t0: 0, clip: "idle_alert" }, { t0: 9.0, clip: "walk", to: P("w2", -3.6, 0), face: P("w2", 10, 0), arrive: 14.0, fade: 0.35 }, { t0: 14.0, clip: "idle_alert", fade: 0.45 }],
  upper: [{ t0: 8.6, clip: "longgun_raise", fade: 0.1 }, { t0: 9.08, clip: "longgun_aim", fade: 0.08 }],
} };
fire(11.0, "w2", "b1", 9.3);
fire(12.5, "w2", "b2", 11.3);
// (the aim stays on the fallen to the end of the back-off: a stepping-back gunner covers what he shot)
aims.w2.push({ t0: 12.6, t1: 14.45, target: { actor: "b2", y: 0.9 }, fade: 0.3, fadeOut: 0.45 });

// --- C) strafing across a line of the dead while keeping aim: left (to -z: he faces +x), then right on a back diagonal
[["c1", -2.6], ["c2", -0.9], ["c3", 0.8], ["c4", 2.5]].forEach(([id, z], i) => dead(id, [GUNNER.w3[0] + 9, z], 17.0 + i * 0.3, "z_wander", [GUNNER.w3[0] + 4, z]));
const lineMid = [GUNNER.w3[0] + 9, 0];
actors.w3 = { motion: {
  start: { pos: GUNNER.w3, yaw: R },
  segs: [
    { t0: 0, clip: "idle_alert" },
    { t0: 17.6, clip: "walk", to: P("w3", 0, -3.6), face: lineMid, arrive: 22.6, fade: 0.35 },
    // (a reversal: one beat planted between the two ways — the foot patterns of opposite strafes do not crossfade)
    { t0: 22.6, clip: "idle_alert", fade: 0.3 },
    { t0: 23.0, clip: "walk", to: P("w3", -1.0, -0.8), face: lineMid, arrive: 26.4, fade: 0.35, phase: 0.12 }, // (the right foot leads: the left stays planted through the blend)
    { t0: 26.4, clip: "idle_alert", fade: 0.45 },
  ],
  upper: [{ t0: 17.1, clip: "longgun_raise", fade: 0.1 }, { t0: 17.58, clip: "longgun_aim", fade: 0.08 }],
} };
fire(19.0, "w3", "c4", 17.7);
fire(20.6, "w3", "c3", 19.3);
fire(22.2, "w3", "c2", 20.9);
fire(24.4, "w3", "c1", 22.5);
// (and on the downed line to the end of the strafe back)
aims.w3.push({ t0: 24.5, t1: 26.85, target: [lineMid[0], 0.9, -1.2], fade: 0.35, fadeOut: 0.45 });

// --- D) cover: low run -> brake into the crouch behind a crate -> pop up, fire twice -> duck under rounds -> roll to the next cover
const D4 = { run: 27.4, arrive: 28.9, crouch: 29.4, pop: 30.2, flinch: 32.5, roll: 34.0 };
const RAIDER = [-0.04, 0.3, 0.62]; // (the raider's rounds, from the duck)
const ROLL_DUR = getClip("roll_to_cover").dur; // (1.9 s: the drop and the push-up slowed so no joint snaps)
const rollYaw = R; // (the roll goes to its right, along behind the cover; it comes up facing the way it faced)
actors.w4 = { motion: {
  start: { pos: GUNNER.w4, yaw: R },
  segs: [
    { t0: 0, clip: "idle_alert" },
    { t0: D4.run, clip: "run_to_cover", to: P("w4", 3.2, 0), arrive: D4.arrive, fade: 0.3 },
    { t0: D4.arrive, clip: "cover_arrive", fade: 0.15 },
    { t0: D4.crouch, clip: "cover_crouch", fade: 0.3 },
    { t0: D4.pop, clip: "cover_pop", fade: 0.2 },
    { t0: D4.pop + 1.7, clip: "cover_crouch", fade: 0.25 },
    { t0: D4.roll, clip: "roll_to_cover", fade: 0.2 },
    { t0: D4.roll + ROLL_DUR, clip: "cover_crouch", fade: 0.25 },
  ],
  // (the duck, and a twitch on each of the raider's three rounds as it cracks into the crate)
  add: [{ t0: D4.flinch, t1: D4.flinch + 0.75, clip: "flinch_fire", fade: 0.04, fadeOut: 0.12 }, ...RAIDER.map((dt) => ({ t0: D4.flinch + dt + 0.03, t1: D4.flinch + dt + 0.28, clip: "flinch_jolt", fade: 0.02, fadeOut: 0.06 }))],
} };
dead("d1", P("w4", 13, -0.5), 28.4, "z_chase", { actor: "w4", gap: 0.9, at: 28.4 });
dead("d2", P("w4", 14.2, 0.6), 28.7, "z_chase", { actor: "w4", gap: 0.9, at: 28.7 });
fire(D4.pop + 0.66, "w4", "d1", D4.pop + 0.48);
fire(D4.pop + 1.08, "w4", "d2", D4.pop + 0.9, "head", 0.24); // (cover_pop drops from 0.72 of the clip: the aim lets go with it)
// the raider: draws and fires three rounds into the crate's top edge
actors.e1 = { motion: {
  start: { pos: P("w4", 19, -2.2), yaw: -R - 0.12 },
  segs: [{ t0: 0, clip: "idle_alert" }],
  upper: [{ t0: 31.3, clip: "pistol_draw", fade: 0.12 }, { t0: 32.16, clip: "pistol_aim", fade: 0.08 }, { t0: 35.5, clip: "pistol_low", fade: 0.5 }],
  aim: [{ t0: 31.9, t1: 33.4, target: [GUNNER.w4[0] + 4.5, 1.05, 0], fade: 0.3 }],
} };
for (const t of RAIDER.map((dt) => D4.flinch + dt)) shots.push({ t, actor: "e1", target: [GUNNER.w4[0] + 4.5, 1.08, -0.15 + (t - D4.flinch) * 0.4] });
for (const id of Object.keys(GUNNER)) actors[id].motion.aim = aims[id];

// ---------------------------------------------------------------------------
const cam = (t0, t1, pos0, look0, pos1 = pos0, look1 = look0, fov = 40) => ({ t0, t1, fov, pos0, pos1, look0, look1, ease: "smoothstep" });
const scene = {
  title: "H3 wave 2 — fire on the move, cover",
  duration: DURATION, capsuleRadius: 0.2, audio: {}, primaryShooter: "w1", ballistics: true,
  camera: { fov: 40, shots: [
    cam(0, CUTS[0], [2, 2.0, 9.5], [5, 0.9, 0], [9, 2.0, 9.5], [12, 0.9, 0]),
    cam(CUTS[0], CUTS[1], [PATCH + 3, 2.2, 10.5], [PATCH + 3, 0.9, 0], [PATCH + 1, 2.2, 10.5], [PATCH + 1.5, 0.9, 0]),
    cam(CUTS[1], CUTS[2], [2 * PATCH - 6, 3.2, 1], [2 * PATCH + 5, 0.9, 0]),
    cam(CUTS[2], DURATION, [3 * PATCH + 2, 2.4, 9.5], [3 * PATCH + 5, 0.8, -0.5], [3 * PATCH + 3, 2.4, 8.5], [3 * PATCH + 6, 0.8, -1.2]),
  ] },
  actors, contacts, shots,
};

// rough compile: every round goes where the body is, and the two covers are measured against the crouch / the pop
const entries = Object.entries(cast.actors);
const dimsOf = (id, cfg) => dimsForRig(cfg.rig ?? cast.rig, cfg);
let tracks = compileSceneTracks(scene, entries, dimsOf);
for (const sh of shots) {
  if (!sh.on) continue;
  const tr = tracks.get(sh.on), J = worldJoints(tr, evalTrack(tr, sh.t));
  sh.target = [J.headP.x, J.headP.y, J.headP.z].map((v) => +v.toFixed(3));
  const did = tr.segs.filter((s) => s.t0 >= sh.t - 0.01 && s.t0 <= sh.t + 0.1).map((s) => s.clip.name);
  console.log(`  ${sh.t.toFixed(2).padStart(6)}s  ${sh.actor} -> ${sh.on.padEnd(3)} ${did.join(", ") || "(no fall)"}  @ ${sh.target.join(", ")}`);
  delete sh.on;
  delete sh.zone;
}
const w4 = tracks.get("w4");
const at = (t) => worldJoints(w4, evalTrack(w4, t));
// crouch: the top of the head and the front of the body; pop: the eye and the gun
const J1 = at(D4.pop - 0.1), J2 = at(D4.pop + 0.9), J3 = at(D4.roll + ROLL_DUR + 0.5);
const headTop = J1.headP.y + J1._dims.headR * J1._dims.scale;
const front = Math.max(J1.knLP.x, J1.knRP.x, J1.haLP.x, J1.haRP.x, J1.headP.x + J1._dims.headR * J1._dims.scale);
const coverH = +(headTop + 0.06).toFixed(2);
console.log(`  cover: crouched head top ${headTop.toFixed(2)} m, front of the body x ${front.toFixed(2)} · popped head ${J2.headP.y.toFixed(2)} m, shoulders ${Math.max(J2.shLP.y, J2.shRP.y).toFixed(2)} m, hands ${J2.haRP.y.toFixed(2)} m -> crate height ${coverH} m`);
const crate1 = { x: +(front + 0.3).toFixed(2), z: J1.pelvisP.z };
// the second cover: in front of where the roll ends, as far ahead of the crouch as the first one
const r3 = { x: J3.pelvisP.x, z: J3.pelvisP.z };
const crate2 = { x: +(crate1.x + 0.25 + (r3.x - J1.pelvisP.x)).toFixed(2), z: +(r3.z + 0.15).toFixed(2) };
console.log(`  roll ends at ${r3.x.toFixed(2)}, ${r3.z.toFixed(2)} -> second cover at ${crate2.x}, ${crate2.z}`);

const orbs = [];
for (let i = 0; i < 40; i++) {
  const h = (n) => { const x = Math.sin((i + 1) * n) * 43758.5453; return x - Math.floor(x); };
  orbs.push({ type: "glow_orb", pos: [-10 + h(12.9898) * 120, 2.4 + h(78.233) * 3, -8 - h(39.425) * 8], r: 0.1, color: i % 5 === 3 ? "#6fc7ff" : "#ffae55", power: 4 });
}
const world = {
  name: "H3 wave 2 move test (night lot)",
  background: "#070b12", fog: { color: "#0a111c", density: 0.026 },
  look: { mode: "cine", tone: "aces", exposure: 1.12, env: 0.18, ao: { radius: 0.35, intensity: 1 }, bloom: { strength: 0.3, radius: 0.6, threshold: 1.12 }, dof: null, vignette: 0.35 },
  textures: { floorConcrete: { file: "common/floor_concrete.jpg", repeatX: 1, repeatY: 1 }, wallHall: { file: "common/wall_corridor.jpg", repeatX: 1, repeatY: 1 } },
  lights: [
    { type: "hemisphere", sky: "#6a84b4", ground: "#1b1f2a", intensity: 0.7 },
    { id: "key", type: "directional", color: "#ffe9d2", intensity: 1.9, pos: [60, 14, 16], target: [50, 0.9, 0], castShadow: true, shadowSize: 4096, shadowRadius: 4, bounds: [-70, 70, 14, -14], far: 60 },
  ],
  fx: {},
  prefabs: [
    { type: "floor_plane", pos: [50, 0, 0], size: [160, 60], tex: "floorConcrete", repeat: [40, 14], color: "#566070" },
    { type: "wall_box", pos: [50, 5, -18], size: [160, 10, 0.2], tex: "wallHall", repeat: [22, 2] },
    { type: "wall_box", pos: [crate1.x + 0.25, coverH / 2, crate1.z], size: [0.5, coverH, 1.4], color: "#6b5a44" },
    { type: "wall_box", pos: [crate2.x, coverH / 2, crate2.z], size: [0.5, coverH, 0.9], color: "#5d5a52" },
    ...orbs,
  ],
};

ensureDir(OUT);
const write = (name, data) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(data, null, 1) + "\n", "utf8");
write("world.json", world);
write("cast.json", cast);
write("scene.json", scene);
console.log(`[H3 WAVE2 MOVE] wrote ${OUT} (${DURATION}s, ${entries.length} actors, ${contacts.length} contacts, ${shots.length} shots)`);
