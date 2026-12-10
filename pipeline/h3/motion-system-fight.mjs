// Writes the H3 test stage `episodes/_h3_system_fight/`: the SYSTEM items of the combat engine (not clips) side by side —
//   front row: an ELITE hero (cast `combat: { level: "ELITE", main_weapon: "machete" }` -> tempo "fierce": snap wind-ups,
//              chained blows at 0.45 s, 2-frame hit-stops, the whole kit) against four of the dead that come from both sides
//              (a head kill, a head kill, a set-up body blow that only staggers, the kill as it comes on, the last head kill)
//   back row:  an ORDINARY hero (`combat: { level: "ORDINARY", main_weapon: "pipe" }` -> tempo "rough": no technique blows,
//              no combo flow, 3-frame hit-stops, kills >= 1.2 s apart) against two of the dead met one at a time; the second one
//              claws him first (a zombie blow: picked from the zombie family only)
// Every blow is ONE line (`kind: "attack"`, `t: "meet"`, `move: "auto"`); hit-stop, tempo, spacing and the blow pool come from
// the engine (engine/hitstop.js, engine/combat-levels.js). Gates: node pipeline/h3/fight-check.mjs episodes/_h3_system_fight
//   node pipeline/h3/motion-system-fight.mjs     then node pipeline/h3/motion-check.mjs episodes/_h3_system_fight
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, ensureDir } from "../lib/common.mjs";

const ENGINE = path.join(ROOT, "channel", "h3", "engine");
const imp = (f) => import(pathToFileURL(path.join(ENGINE, f)).href);
const { getClip } = await imp("clips/index.js");
const { dimsForRig } = await imp("motion-ik.js");

const OUT = path.join(ROOT, "episodes", "_h3_system_fight");
const R = Math.PI / 2;
const DURATION = 9;
const ZE = ["e1", "e2", "e3", "e4"], ZO = ["o1", "o2"];
const zlook = (i) => ({
  zombie: true, height: 0.98 + (i % 3) * 0.02, expr: "dead_snarl", trousers: ["#2d3548", "#2f3238", "#3a3530"][i % 3], shoes: "#4e3c2f",
  ...[{ shirt: "#8f8676" }, { coat: "#4d5257", hair: "messy_zombie", hairColor: "#282c26" }, { shirt: "#725056", hair: "curly_bun", hairColor: "#1d1714" }, { shirt: "#5f6b52" }][i % 4],
});
const cast = {
  rig: "d",
  actors: {
    fe: { height: 1.03, shirt: "#324c64", vest: "#1e242a", hair: "swept_crop", hairColor: "#282320", trousers: "#1c2530", shoes: "#22262b", melee: "machete", expr: "grim", combat: { level: "ELITE", main_weapon: "machete" } },
    fo: { height: 1.0, hoodie: "#5a4a3c", trousers: "#1c1e23", shoes: "#3b2f27", cap: "#1d1f25", melee: "pipe", expr: "grim", combat: { level: "ORDINARY", main_weapon: "pipe" } },
    ...Object.fromEntries([...ZE, ...ZO].map((id, i) => [id, zlook(i)])),
  },
};

const world = {
  name: "H3 system fight test (night lot, cine look)",
  background: "#070b12",
  fog: { color: "#0a111c", density: 0.03 },
  look: { mode: "cine", tone: "aces", exposure: 1.08, env: 0.16, ao: { radius: 0.35, intensity: 1 }, bloom: { strength: 0.3, radius: 0.6, threshold: 1.12 }, dof: null, vignette: 0.35 },
  textures: { floorConcrete: { file: "common/floor_concrete.jpg", repeatX: 1, repeatY: 1 }, wallHall: { file: "common/wall_corridor.jpg", repeatX: 1, repeatY: 1 } },
  lights: [
    { type: "hemisphere", sky: "#6a84b4", ground: "#1b1f2a", intensity: 0.62 },
    { id: "key", type: "directional", color: "#ffe9d2", intensity: 1.9, pos: [5, 11, 13], target: [0, 0.9, -1.5], castShadow: true, shadowSize: 4096, shadowRadius: 4, bounds: [-14, 14, 12, -12], far: 60 },
    { id: "rimCool", type: "directional", color: "#7fa6ff", intensity: 2.6, pos: [-5, 4.2, -6], target: [0, 1, -1.5] },
  ],
  fx: {},
  prefabs: [
    { type: "floor_plane", pos: [0, 0, 0], size: [60, 40], tex: "floorConcrete", repeat: [14, 10], color: "#566070" },
    { type: "wall_box", pos: [0, 5, -14], size: [60, 10, 0.2], tex: "wallHall", repeat: [8, 2] },
  ],
};

const speedOf = (clipName, id) => {
  const c = getClip(clipName);
  const D = dimsForRig(cast.rig, cast.actors[id]);
  return (c.stride / c.dur) * D.k * D.scale;
};
const actors = {};
const contacts = [];
const hit = (by, on, o = {}) => contacts.push({ kind: "attack", t: "meet", by, on, move: "auto", ...o });
const fighter = (id, x, z, yaw = R, clip = "brace") => (actors[id] = { motion: { start: { pos: [x, z], yaw }, segs: [{ t0: 0, clip }] } });
// one of the dead: at t0 it charges `target` and does not stop until something stops it
const dead = (id, x, z, target, t0, gait = "z_run", gap = 0.55) => {
  const [tx, tz] = actors[target].motion.start.pos;
  const arrive = t0 + (Math.hypot(x - tx, z - tz) - gap) / speedOf(gait, id) + 0.5;
  actors[id] = { motion: { start: { pos: [x, z], yaw: Math.atan2(tx - x, tz - z) }, segs: [{ t0: 0, clip: "z_idle" }, { t0, clip: gait, to: { actor: target, gap, at: t0 }, arrive, through: true, fade: 0.35 }, { t0: arrive, clip: "z_grapple", fade: 0.3 }] } };
};

// --- front row: ELITE, fierce (no `dt`, no `tempo` written: the level gives them)
fighter("fe", 0, 0.5);
dead("e1", 3.6, 0.6, "fe", 0.2);
dead("e2", -4.2, 0.4, "fe", 0.5);
dead("e3", 4.4, 0.3, "fe", 0.8);
dead("e4", -6.4, 0.7, "fe", 1.45);
hit("fe", "e1");
hit("fe", "e2");
hit("fe", "e3", { point: "chest" }); // the set-up: a body blow only staggers it …
hit("fe", "e3"); // … and the kill as it comes on again
hit("fe", "e4");

// --- back row: ORDINARY, rough (one at a time, the second claws him before he gets it)
fighter("fo", 0, -3.2);
dead("o1", 3.8, -3.1, "fo", 0.6, "z_run", 0.6);
dead("o2", 5.6, -3.3, "fo", 1.6, "z_shamble", 0.6);
hit("fo", "o1");
hit("o2", "fo", { point: "chest", strength: 1.1, after: "z_grapple", t: 3.45 }); // a zombie blow, `auto`: claws / lunges only
hit("fo", "o2", { from: 3.95, move: "bat_side" }); // (no `dt`: the level holds the kill >= 1.2 s after his last one; a side swing — the auto pick would thrust at one in his arms)

const cam = (t0, t1, pos0, look0, pos1 = pos0, look1 = look0, fov = 42) => ({ t0, t1, fov, pos0, pos1, look0, look1, ease: "smoothstep" });
const scene = {
  title: "H3 system fight test (hit-stop, tempo, combat levels)",
  duration: DURATION,
  capsuleRadius: 0.2,
  audio: {},
  camera: { fov: 42, shots: [cam(0, DURATION, [0.6, 2.2, 8.6], [0.4, 0.7, -1.3], [0.4, 2.0, 8.0], [0.4, 0.7, -1.3])] },
  actors,
  contacts,
  shots: [],
};

ensureDir(OUT);
const write = (name, data) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(data, null, 1) + "\n", "utf8");
write("world.json", world);
write("cast.json", cast);
write("scene.json", scene);
console.log(`[H3 SYSTEM FIGHT] wrote ${OUT} (${DURATION}s, ${Object.keys(cast.actors).length} actors, ${contacts.length} contacts)`);
