// Writes the H3 mocap test stage `episodes/_h3_mocap_reel/` (world.json, cast.json, scene.json): three short
// scenes that chain motion-capture clips (and a few hand-keyed ones) to judge how they join —
//   1) a scout: look around -> sneak -> duck -> scared -> back away -> falls backward -> the dead throws itself at
//      the legs to bite (the nearest part of a body that is down) -> the scout kicks it off -> gets up -> limps off
//   2) a brawl: the dead staggers in (drunk gait) -> punch (hit reaction) -> kick (knocked down) -> gets up
//      (mocap) -> the fighter steps in -> punch combo -> head hit, it drops
//   3) two parades: five gaits of the dead, then three wounded / tired gaits of the living
//   node pipeline/h3/mocap-reel.mjs     then build + render like any stage
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, ensureDir } from "../lib/common.mjs";

const ENGINE = path.join(ROOT, "channel", "h3", "engine");
const imp = (f) => import(pathToFileURL(path.join(ENGINE, f)).href);
const { getClip } = await imp("clips/index.js");
const { dimsForRig } = await imp("motion-ik.js");
const { compileTrack, rootAt, trackEvents } = await imp("motion-track.js");

const OUT = path.join(ROOT, "episodes", "_h3_mocap_reel");
const R = Math.PI / 2;
const DURATION = 38.5;
const CUT = [19.6, 30.5, 34.6];

const cast = {
  rig: "d",
  actors: {
    scout: { height: 1, hoodie: "#3a3e47", trousers: "#1c1e23", shoes: "#5d4737", cap: "#1d1f25", backpack: "#4b4737", expr: "focused" },
    fighter: { height: 1.03, shirt: "#324c64", vest: "#1e242a", hair: "swept_crop", hairColor: "#282320", trousers: "#1c2530", shoes: "#22262b", expr: "grim" },
    zb: { zombie: true, height: 1, shirt: "#8f8676", trousers: "#2d3548", shoes: "#4e3c2f", expr: "dead_snarl" },
    zs: { zombie: true, height: 1.02, coat: "#51483f", trousers: "#2f3238", shoes: "#3a3530", expr: "dead_snarl" },
    zp1: { zombie: true, height: 1, coat: "#4d5257", hair: "messy_zombie", hairColor: "#282c26", trousers: "#2f3238", shoes: "#3a3530", expr: "dead_snarl" },
    zp2: { zombie: true, height: 0.96, shirt: "#725056", hair: "curly_bun", hairColor: "#1d1714", trousers: "#2d3548", shoes: "#4e3c2f", expr: "dead_snarl" },
    zp3: { zombie: true, height: 1.02, shirt: "#5e676d", trousers: "#2d3548", shoes: "#4e3c2f", expr: "dead_snarl" },
    zp4: { zombie: true, height: 0.98, shirt: "#6d6a52", trousers: "#33302c", shoes: "#3a3530", expr: "dead_snarl" },
    zp5: { zombie: true, height: 1, coat: "#3f4a44", trousers: "#2f3238", shoes: "#3a3530", expr: "dead_snarl" },
    hp1: { height: 0.98, coat: "#4a4038", trousers: "#1c1e23", shoes: "#3b2f27", hair: "crop", hairColor: "#2a2422", expr: "sad" },
    hp2: { height: 1, shirt: "#c7d3d8", hair: "crop", hairColor: "#6a6e73", trousers: "#262b33", shoes: "#22262b", expr: "sad" },
    hp3: { height: 1.01, hoodie: "#5a4a3c", trousers: "#1c1e23", shoes: "#3b2f27", expr: "sad" },
  },
};

const h = (i, n) => {
  const x = Math.sin((i + 1) * n) * 43758.5453;
  return x - Math.floor(x);
};
const orbs = [];
for (let i = 0; i < 44; i++) {
  const teal = i % 5 === 3;
  orbs.push({ type: "glow_orb", pos: [-16 + h(i, 12.9898) * 56, 2.4 + h(i, 78.233) * 3.2, -8 - h(i, 39.425) * 8], r: 0.08 + h(i, 4.1) * 0.12, color: teal ? "#6fc7ff" : "#ffae55", power: teal ? 3.2 : 4.2 });
}
const world = {
  name: "H3 mocap reel (night lot, cine look)",
  background: "#070b12",
  fog: { color: "#0a111c", density: 0.03 },
  look: { mode: "cine", tone: "aces", exposure: 1.08, env: 0.16, ao: { radius: 0.35, intensity: 1 }, bloom: { strength: 0.3, radius: 0.6, threshold: 1.12 }, dof: null, vignette: 0.35 },
  textures: { floorConcrete: { file: "common/floor_concrete.jpg", repeatX: 1, repeatY: 1 }, wallHall: { file: "common/wall_corridor.jpg", repeatX: 1, repeatY: 1 } },
  lights: [
    { type: "hemisphere", sky: "#6a84b4", ground: "#1b1f2a", intensity: 0.62 },
    { id: "key", type: "directional", color: "#ffe9d2", intensity: 1.9, pos: [22, 11, 13], target: [16, 0.9, 0], castShadow: true, shadowSize: 4096, shadowRadius: 4, bounds: [-34, 34, 12, -12], far: 48 },
    { id: "rimCool", type: "directional", color: "#7fa6ff", intensity: 2.6, pos: [7, 4.2, -3], target: [12, 1, 0.5] },
    { id: "rimWarm", type: "directional", color: "#ff9d4d", intensity: 1.5, pos: [17, 2.6, -3.5], target: [12, 1.1, 0.5] },
  ],
  fx: {},
  prefabs: [
    { type: "floor_plane", pos: [12, 0, 0], size: [96, 60], tex: "floorConcrete", repeat: [22, 14], color: "#566070" },
    { type: "wall_box", pos: [12, 5, -18], size: [96, 10, 0.2], tex: "wallHall", repeat: [12, 2] },
    ...orbs,
  ],
};

// travel speed of a gait on an actor (world m/s), and a "walk this gait from here for T seconds" target
const speedOf = (clipName, id) => {
  const c = getClip(clipName);
  const D = dimsForRig(cast.rig, cast.actors[id]);
  return (c.stride / c.dur) * D.k * D.scale;
};
const cam = (t0, t1, pos0, look0, pos1 = pos0, look1 = look0, fov = 40) => ({ t0, t1, fov, pos0, pos1, look0, look1, ease: "smoothstep" });

// --- scene 1: the scout
const sneakV = speedOf("sneak_mocap", "scout"), backV = speedOf("walk_back_mocap", "scout"), limpV = speedOf("limp_mocap", "scout");
const x0 = -8.2;
const xSneak = x0 + sneakV * (3.4 - 0.7);
const xBack = xSneak - backV * (2.4 - 0.7);
const TS = { lunge: 12.25, kick: 12.9, up: 15.0 };
const scout = {
  motion: {
    start: { pos: [x0, 0.6], yaw: R },
    segs: [
      { t0: 0, clip: "look_around_mocap", offset: 0.6 },
      { t0: 2.2, clip: "sneak_mocap", to: [xSneak, 0.6], fade: 0.5 },
      { t0: 5.6, clip: "duck_mocap", yaw: R, fade: 0.3, match: 0.25 },
      { t0: 7.85, clip: "scared_mocap", offset: 0.4, fade: 0.3 },
      { t0: 9.2, clip: "walk_back_mocap", to: [xBack, 0.6], fade: 0.35 },
      { t0: 11.6, clip: "rug_fall_mocap", yaw: R, fade: 0.3, match: 0.3 },
      // down, and it is coming: up on the elbows, kicking at it, pushing away
      { t0: TS.kick, clip: "ground_kick_back", by: [-0.42, 0], arrive: TS.up + 0.3, yaw: R, fade: 0.5 },
      { t0: TS.up, clip: "getup_quick_mocap", fade: 0.5, match: 0.2 },
      { t0: TS.up + 3.0, clip: "limp_mocap", to: [xBack - 2.4, 1.3], fade: 0.4 },
      { t0: DURATION + 1, clip: "idle_alert", fade: 0.4 },
    ],
  },
  exprTracks: [{ t0: 5.6, t1: TS.up, expr: "panic" }, { t0: TS.up, t1: DURATION, expr: "grim" }],
};
// the kicks of the scout on the ground; the last one before it gets up throws the dead one off
const scoutKicks = trackEvents(compileTrack(scout.motion, { id: "scout", dims: dimsForRig(cast.rig, cast.actors.scout), duration: DURATION }))
  .filter((e) => e.name.startsWith("kick_") && e.t > TS.kick + 0.45 && e.t < TS.up - 0.1);
const kickOff = scoutKicks[scoutKicks.length - 1];

// the reason for it all: one of the dead walks in from the right (the scout sees it, backs away, trips)
const mummyV = speedOf("z_mummy_mocap", "zs");
const zsX0 = xSneak + 5.2;
const zs = {
  motion: {
    start: { pos: [zsX0, 0.75], yaw: -R },
    segs: [
      { t0: 0, clip: "z_idle" },
      { t0: 3.0, clip: "z_mummy_mocap", to: [xBack + 1.5, 0.75], arrive: TS.lunge, fade: 0.4 },
      // the prey is down: it throws itself at it (the dead never stand and watch)
      { t0: TS.lunge, clip: "z_lunge_bite", to: [xBack + 0.86, 0.7], fade: 0.3 },
      // kicked in the chest: thrown onto its back — and up again, after it
      // (from the crouch straight onto its back — it does not stand up first)
      { t0: kickOff.t + 0.02, clip: "z_knockoff_crouch", yaw: -R, fade: 0.1 },
      { t0: kickOff.t + 1.6, clip: "z_getup_back", fade: 0.3 },
      { t0: kickOff.t + 3.7, clip: "z_mummy_mocap", to: [xBack - 1.2, 1.0], arrive: DURATION, fade: 0.4 },
    ],
  },
};

// --- scene 2: the brawl
const T = { punch: 21.9, kick: 23.1, combo: 28.05 };
const strikeAt = (name, t0) => t0 + getClip(name).strike.u * getClip(name).dur;
T.punchHit = strikeAt("punch_mocap", T.punch);
T.kickHit = strikeAt("kick_mocap", T.kick);
T.comboHit = strikeAt("punch_combo_mocap", T.combo);
const zbStop = 13.5;
const drunkV = speedOf("z_drunk_mocap", "zb");
const zb = {
  motion: {
    start: { pos: [zbStop + drunkV * (5.0 - 0.7), 0.5], yaw: -R },
    segs: [
      { t0: 0, clip: "z_idle" },
      { t0: 17.0, clip: "z_drunk_mocap", to: [zbStop, 0.5], fade: 0.4 },
      { t0: 22.0, clip: "z_idle", yaw: -R, fade: 0.4 },
      { t0: T.kickHit, clip: "z_knockdown_back", yaw: -R, fade: 0.07 },
      { t0: 25.7, clip: "z_getup_quick_mocap", fade: 0.35 },
      { t0: 28.7, clip: "z_idle", yaw: -R, fade: 0.3 },
      { t0: T.comboHit, clip: "z_dead_back", yaw: -R, fade: 0.06 },
    ],
  },
};
// where the dead stands once it is up again: the fighter steps in to arm's length of that spot, not into it
const zbUpX = rootAt(compileTrack(zb.motion, { dims: dimsForRig(cast.rig, cast.actors.zb), duration: DURATION, zombie: true }), 28.6).x;
const fighter = {
  motion: {
    start: { pos: [12.75, 0.5], yaw: R },
    segs: [
      { t0: 0, clip: "idle_alert" },
      { t0: T.punch, clip: "punch_mocap", yaw: R, fade: 0.15 },
      { t0: T.kick, clip: "kick_mocap", yaw: R, fade: 0.15 },
      { t0: 25.1, clip: "idle_alert", yaw: R, fade: 0.3 },
      { t0: 25.6, clip: "walk", to: [zbUpX - 0.85, 0.5], fade: 0.35 },
      { t0: 27.6, clip: "idle_alert", yaw: R, fade: 0.35 },
      { t0: T.combo, clip: "punch_combo_mocap", yaw: R, fade: 0.15 },
      { t0: T.combo + 2.0, clip: "idle_alert", yaw: R, fade: 0.35 },
    ],
    look: [{ t0: 19.6, t1: DURATION, target: { actor: "zb", y: 1.3 }, weight: 0.6, fade: 0.5 }],
  },
};
// --- scene 3: two parades (they set off shortly before their shot and are still walking when it ends)
const parade = {};
const walker = (id, clip, x, z, dir, t0) => {
  const v = speedOf(clip, id);
  const idle = cast.actors[id].zombie ? "z_idle" : "idle_alert";
  parade[id] = {
    motion: {
      start: { pos: [x, z], yaw: dir > 0 ? R : -R },
      segs: [{ t0: 0, clip: idle }, { t0, clip, to: [x + dir * v * (DURATION + 1 - t0 - 0.35), z], fade: 0.4 }, { t0: DURATION + 1, clip: idle, fade: 0.4 }],
    },
  };
};
const TZ = CUT[1] - 0.9, TH = CUT[2] - 0.9;
walker("zp4", "z_hurt_mocap", 24.6, 3.0, -1, TZ);
walker("zp1", "z_mummy_mocap", 26.6, 1.5, -1, TZ);
walker("zp5", "z_limp_mocap", 28.2, 0.0, -1, TZ);
walker("zp2", "z_drunk_mocap", 29.8, -1.5, -1, TZ);
walker("zp3", "z_dragleg_mocap", 31.2, -3.0, -1, TZ);
walker("hp2", "walk_tired_mocap", 38.4, 1.6, 1, TH);
walker("hp1", "hurt_stomach_mocap", 36.4, 0.0, 1, TH);
walker("hp3", "walk_old_mocap", 34.6, -1.6, 1, TH);

const scene = {
  title: "H3 mocap reel",
  duration: DURATION,
  capsuleRadius: 0.2,
  audio: {},
  camera: {
    fov: 40,
    shots: [
      cam(0, CUT[0], [-7.4, 1.2, 6.4], [-7.4, 0.85, 0.6], [-7.0, 1.1, 5.9], [-7.2, 0.75, 0.8]),
      cam(CUT[0], CUT[1], [13.8, 1.2, 6.2], [13.8, 0.85, 0.5], [14.1, 1.1, 5.7], [14.1, 0.75, 0.5]),
      cam(CUT[1], CUT[2], [27.0, 2.6, 10.6], [27.0, 0.7, 0.0], [26.4, 2.4, 10.0], [26.4, 0.7, 0.0]),
      cam(CUT[2], DURATION, [37.6, 2.2, 8.6], [37.6, 0.75, 0.0], [38.2, 2.0, 8.2], [38.2, 0.75, 0.0]),
    ],
  },
  actors: { scout, zs, fighter, zb, ...parade },
  // blows that land: the fist / the foot goes to the body at the moment the clip strikes, the struck one reacts
  contacts: [
    // the dead on the one who fell: face and hands go for the nearest part of the body, until the kick lands
    { kind: "bite", t0: TS.lunge + 0.35, t1: kickOff.t + 0.14, handsFrom: TS.lunge + 0.6, by: "zs", on: "scout", point: "nearest", fade: 0.3, fadeOut: 0.22 },
    ...scoutKicks.map((e) => ({ kind: "strike", t: e.t, by: "scout", limb: e.name === "kick_L" ? "footL" : "footR", on: "zs", point: e.name === "kick_L" ? "shoulderR" : "shoulderL", strength: e === kickOff ? 1.3 : 0.4, lead: 0.14, hold: 0.03, lean: 0 })),
    { kind: "strike", t: T.punchHit, by: "fighter", limb: getClip("punch_mocap").strike.limb, on: "zb", point: "head", strength: 1.3, side: -0.5 },
    { kind: "strike", t: T.kickHit, by: "fighter", limb: getClip("kick_mocap").strike.limb, on: "zb", point: "chest", strength: 1.0, lead: 0.14 },
    { kind: "strike", t: T.comboHit, by: "fighter", limb: getClip("punch_combo_mocap").strike.limb, on: "zb", point: "head", strength: 0.8 },
  ],
  shots: [],
};

ensureDir(OUT);
const write = (name, data) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(data, null, 1) + "\n", "utf8");
write("world.json", world);
write("cast.json", cast);
write("scene.json", scene);
console.log(`[H3 MOCAP REEL] wrote ${OUT} (${DURATION}s, ${Object.keys(cast.actors).length} actors)`);
