// Writes the H3 shot test stage `episodes/_h3_shot_test/`: rounds that land — the GUN x the ZONE (engine/ballistics.js).
//   A) a HANDGUN   shoulder L / shoulder R / chest = a jolt, it walks on · head = it drops onto its seat and tips over
//                  (the dice, then the four ways side by side) · a leg from the front / from its flank / from behind =
//                  down TOWARD the round, the dead crawl on
//   B) a LONG GUN  head from the front (x2) / its flank / behind = thrown AWAY · torso right / left = it reels to that
//                  side, gets up, comes on · belly = folds, over backward · a leg · the head shots that end them
//   C) a HEAVY GUN an arm / the torso / a leg = the limb comes off (a doll's: no blood), a kill · the head = thrown hard
//   node pipeline/h3/motion-shots.mjs     then build + render like any stage
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, ensureDir } from "../lib/common.mjs";

const ENGINE = path.join(ROOT, "channel", "h3", "engine");
const imp = (f) => import(pathToFileURL(path.join(ENGINE, f)).href);
const { getClip } = await imp("clips/index.js");
const { dimsForRig } = await imp("motion-ik.js");
const { compileSceneTracks, evalTrack, worldJoints } = await imp("motion-track.js");
const { paceMps } = await imp("pace.js");

const OUT = process.env.H3_SHOT_TEST_DIR || path.join(ROOT, "episodes", "_h3_shot_test");
const R = Math.PI / 2;
const DURATION = 41.5;
const CUTS = [4.9, 9.5, 14.6, 19.6, 29.6, 35.0];

const LOOKS = [{ shirt: "#8f8676" }, { coat: "#4d5257", hair: "messy_zombie", hairColor: "#282c26" }, { shirt: "#725056", hair: "curly_bun", hairColor: "#1d1714" }, { shirt: "#5f6b52" }, { hoodie: "#57504a" }];
const zombieLook = (i) => ({ zombie: true, height: 0.98 + (i % 3) * 0.02, expr: "dead_snarl", trousers: ["#2d3548", "#2f3238", "#3a3530"][i % 3], shoes: "#4e3c2f", ...LOOKS[i % LOOKS.length] });
const DEAD = ["pa1", "pa2", "pa3", "pa4", "pa5", "pl1", "pl2", "pl3", "lb1", "lb2", "lb3", "lb4", "lt1", "lt2", "lt3", "ll1", "hc1", "hc2", "hc3", "hc4", "hc5", "hc6", "hc7"];

const cast = {
  rig: "d",
  actors: {
    // one gunner per take (each take has its own patch of the lot, 24 m apart, so that nothing of another take is in
    // the picture). The gun class is read off the cast (`scene.ballistics`): pistol / longGun / `gun: "heavy"`
    ...Object.fromEntries(["p1", "p2", "p3"].map((id) => [id, { height: 1, hoodie: "#3a3e47", trousers: "#1c1e23", shoes: "#5d4737", cap: "#1d1f25", pistol: true, expr: "focused" }])),
    ...Object.fromEntries(["l1", "l2"].map((id) => [id, { height: 1.02, shirt: "#2b4257", vest: "#1a2026", helmet: "#1d2329", trousers: "#1c2530", shoes: "#22262b", longGun: true, expr: "focused" }])),
    ...Object.fromEntries(["h1", "h2"].map((id) => [id, { height: 1.04, coat: "#3b3a2e", trousers: "#23261f", shoes: "#22262b", hair: "crop", hairColor: "#2a2422", heavyGun: true, expr: "grim" }])),
    ...Object.fromEntries(DEAD.map((id, i) => [id, zombieLook(i)])),
  },
};

const h = (i, n) => {
  const x = Math.sin((i + 1) * n) * 43758.5453;
  return x - Math.floor(x);
};
const orbs = [];
for (let i = 0; i < 80; i++) {
  const teal = i % 5 === 3;
  orbs.push({ type: "glow_orb", pos: [-12 + h(i, 12.9898) * 180, 2.4 + h(i, 78.233) * 3.2, -8 - h(i, 39.425) * 8], r: 0.08 + h(i, 4.1) * 0.12, color: teal ? "#6fc7ff" : "#ffae55", power: teal ? 3.2 : 4.2 });
}
const world = {
  name: "H3 shot test (night lot, cine look)",
  background: "#070b12",
  fog: { color: "#0a111c", density: 0.026 },
  look: { mode: "cine", tone: "aces", exposure: 1.12, env: 0.18, ao: { radius: 0.35, intensity: 1 }, bloom: { strength: 0.3, radius: 0.6, threshold: 1.12 }, dof: null, vignette: 0.35 },
  textures: { floorConcrete: { file: "common/floor_concrete.jpg", repeatX: 1, repeatY: 1 }, wallHall: { file: "common/wall_corridor.jpg", repeatX: 1, repeatY: 1 } },
  lights: [
    { type: "hemisphere", sky: "#6a84b4", ground: "#1b1f2a", intensity: 0.7 },
    { id: "key", type: "directional", color: "#ffe9d2", intensity: 1.9, pos: [78, 14, 16], target: [72, 0.9, 0], castShadow: true, shadowSize: 4096, shadowRadius: 4, bounds: [-88, 88, 14, -14], far: 60 },
    { id: "rimCool", type: "directional", color: "#7fa6ff", intensity: 2.4, pos: [64, 4.2, -5], target: [72, 1, 0.5] },
    { id: "rimWarm", type: "directional", color: "#ff9d4d", intensity: 1.4, pos: [80, 2.6, -5.5], target: [72, 1.1, 0.5] },
  ],
  fx: {},
  prefabs: [
    { type: "floor_plane", pos: [72, 0, 0], size: [230, 60], tex: "floorConcrete", repeat: [53, 14], color: "#566070" },
    { type: "wall_box", pos: [72, 5, -18], size: [230, 10, 0.2], tex: "wallHall", repeat: [30, 2] },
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
const actors = {};
const contacts = [];
const shots = [];
const PATCH = 24;
const TAKES = ["p1", "p2", "p3", "l1", "l2", "h1", "h2"];
const GUNNER = Object.fromEntries(TAKES.map((id, i) => [id, [i * PATCH, 0]]));
const aims = Object.fromEntries(TAKES.map((id) => [id, []]));

// Paces (engine/pace.js, owner 2026-12-09): the dead that go at a gunner CHASE (160 % of a person's walk — a fast lurch,
// not a run); the ones that only drift about WANDER (20 %); one with a leg shot crawls by its arms (40 %).
const mps = (id, pace) => paceMps(pace, dimsForRig(cast.rig, cast.actors[id]));
/** One of the dead that goes at a gunner; it is `hitDx` metres in front of the gun at `tHit` (its first round). */
const toward = (id, who, hitDx, z, tHit, t0) => {
  const [gx] = GUNNER[who], x = gx + hitDx + mps(id, "z_chase") * Math.max(0, tHit - t0 - 0.3);
  actors[id] = { motion: { start: { pos: [x, z], yaw: -R }, segs: [{ t0: 0, clip: "z_idle" }, { t0, pace: "z_chase", to: { actor: who, gap: 0.9, at: t0 }, through: true, fade: 0.35 }] } };
};
/** One that drifts from a toward b, with no eye for the gun (across the line of fire, or away from it). */
const walk = (id, a, b, t0) => {
  actors[id] = { motion: { start: { pos: a, yaw: Math.atan2(b[0] - a[0], b[1] - a[1]) }, segs: [{ t0: 0, clip: "z_idle" }, { t0, pace: "z_wander", to: b, fade: 0.35 }] } };
};
/** A round: the gunner aims, fires; what the body does is the engine's business (gun class from the cast). */
const fire = (t, who, id, zone, side, more = {}) => {
  shots.push({ t, actor: who, on: id, zone, side });
  aims[who].push({ t0: t - 0.55, t1: t + 0.25, target: [GUNNER[who][0] + 6, 1.2, 0], fade: 0.25, fadeOut: 0.2 });
  contacts.push({ kind: "fall", t: t + 0.03, actor: id, cause: "shot", zone, ...(side ? { side } : {}), from: { actor: who }, ...more });
};

// (in every take the targets are hit apart ALONG the line of fire — side by side for the camera, which looks across it)
const at = (who, dx, z) => [GUNNER[who][0] + dx, z];
// --- A) the HANDGUN
toward("pa1", "p1", 4.9, 0.5, 4.5, 0.2);
fire(1.7, "p1", "pa1", "shoulder", "L");
fire(2.6, "p1", "pa1", "shoulder", "R");
fire(3.5, "p1", "pa1", "torso");
fire(4.5, "p1", "pa1", "head", null, { topple: "right" });
[["pa2", 5.0, -0.8, "back"], ["pa3", 7.0, 0.9, "left"], ["pa4", 9.0, -0.5, "right"], ["pa5", 11.0, 1.0, "front"]].forEach(([id, dx, z, topple], i) => {
  toward(id, "p2", dx, z, 6.3 + i * 0.8, 4.9);
  fire(6.3 + i * 0.8, "p2", id, "head", null, i === 0 ? {} : { topple }); // (the first: the dice say which way)
});
// a leg: wherever the round comes from, it turns that way as the leg gives, goes down on its face toward the gun —
// and never gets up: it crawls at the gun by its arms
walk("pl3", at("p3", 3.0, 1.2), at("p3", 12, 1.2), 9.5);
fire(10.6, "p3", "pl3", "leg", "L"); // from behind
walk("pl2", at("p3", 6.5, -1.4), at("p3", 6.5, 6), 9.5);
fire(11.6, "p3", "pl2", "leg", "R"); // from its flank
toward("pl1", "p3", 10.0, -0.4, 12.6, 11.4);
fire(12.6, "p3", "pl1", "leg", "L"); // from the front

// --- B) the LONG GUN
walk("lb4", at("l1", 3.0, 2.0), at("l1", 12, 2.0), 14.7);
fire(16.0, "l1", "lb4", "head"); // from behind: thrown forward
walk("lb3", at("l1", 6.0, -1.6), at("l1", 6.0, 6), 14.7);
fire(16.9, "l1", "lb3", "head"); // from its flank: over away from the round
toward("lb2", "l1", 8.8, 0.9, 17.8, 15.6);
fire(17.8, "l1", "lb2", "head");
toward("lb1", "l1", 11.2, -0.6, 18.7, 16.5);
fire(18.7, "l1", "lb1", "head");
toward("ll1", "l2", 6.5, 1.2, 20.6, 19.4);
fire(20.6, "l2", "ll1", "leg", "R");
toward("lt1", "l2", 8.6, -0.8, 21.4, 19.4);
fire(21.4, "l2", "lt1", "torso", "R");
toward("lt2", "l2", 10.6, 0.6, 22.2, 19.4);
fire(22.2, "l2", "lt2", "torso", "L");
toward("lt3", "l2", 12.4, -0.5, 23.0, 19.4);
fire(23.0, "l2", "lt3", "belly");
// … they are up again and coming (the one with the leg shot crawls): the head shots that end them
fire(26.4, "l2", "lt1", "head");
fire(27.1, "l2", "lt2", "head");
fire(27.8, "l2", "lt3", "head");
fire(28.5, "l2", "ll1", "head");

// --- C) the HEAVY GUN: whatever it hits comes off, and the body is down for good
toward("hc1", "h1", 5.0, -0.8, 31.0, 29.8);
fire(31.0, "h1", "hc1", "arm", "L");
toward("hc3", "h1", 7.0, 0.9, 32.0, 29.8);
fire(32.0, "h1", "hc3", "leg", "R");
toward("hc2", "h1", 9.0, -0.5, 33.0, 29.8);
fire(33.0, "h1", "hc2", "torso", "R");
toward("hc4", "h1", 11.0, 0.8, 34.0, 29.8);
fire(34.0, "h1", "hc4", "head");
walk("hc6", at("h2", 3.0, 1.6), at("h2", 12, 1.6), 35.0);
fire(36.4, "h2", "hc6", "leg", "L");
walk("hc5", at("h2", 6.5, -1.4), at("h2", 6.5, 6), 35.0);
fire(37.3, "h2", "hc5", "torso");
toward("hc7", "h2", 10.0, -0.6, 38.2, 36.6);
fire(38.2, "h2", "hc7", "arm", "R");

const gunner = (who, t0, t1, pistol) => {
  actors[who] = {
    motion: {
      start: { pos: GUNNER[who], yaw: R },
      segs: [{ t0: 0, clip: "idle_alert" }],
      upper: pistol
        ? [{ t0: t0 + 0.1, clip: "pistol_draw", fade: 0.12 }, { t0: t0 + 0.96, clip: "pistol_aim", fade: 0.08 }, { t0: t1, clip: "pistol_low", fade: 0.5 }]
        : [{ t0: t0 + 0.1, clip: "longgun_raise", fade: 0.1 }, { t0: t0 + 0.58, clip: "longgun_aim", fade: 0.08 }, { t0: t1, clip: "longgun_ready", fade: 0.6 }],
      aim: aims[who],
    },
  };
};
// (each draws a little before its take begins)
[0, ...CUTS].forEach((t, i) => gunner(TAKES[i], Math.max(0, t - 0.8), (CUTS[i] ?? DURATION) - 0.9, i < 3));

// the camera of a take: wide from the gun's side — the gunner at the left edge, so that "toward the round" / "away from
// the round" can be read
const wide = (i, t0, t1) => {
  const x = i * PATCH;
  return cam(t0, t1, [x + 5.0, 2.3, 12.0], [x + 6.5, 0.85, 0.0], [x + 5.4, 2.1, 11.6], [x + 6.7, 0.8, 0.0]);
};

const scene = {
  title: "H3 shot test",
  duration: DURATION,
  capsuleRadius: 0.2,
  audio: {},
  primaryShooter: "p1",
  ballistics: true,
  camera: {
    fov: 40,
    shots: [
      // The first take is framed below, after evaluating the staggered walk.
      ...CUTS.map((t, i) => wide(i + 1, t, CUTS[i + 1] ?? DURATION)),
    ],
  },
  actors,
  contacts,
  shots,
};

// every round goes where the body really is at that moment: the stage is compiled once with rough targets, the points
// are read off the tracks and written back; and the table of what each round did is printed
{
  const entries = Object.entries(cast.actors);
  const tracks = compileSceneTracks(scene, entries, (id, cfg) => dimsForRig(cfg.rig ?? cast.rig, cfg));
  const counts = Object.fromEntries(TAKES.map((id) => [id, 0]));
  for (const sh of shots) {
    const tr = tracks.get(sh.on), J = worldJoints(tr, evalTrack(tr, sh.t)), S = sh.side || "R";
    const p = sh.zone === "head" ? J.headP : sh.zone === "leg" ? J[`kn${S}P`] : sh.zone === "shoulder" ? J[`sh${S}P`] : sh.zone === "arm" ? J[`el${S}P`] : sh.zone === "belly" ? J.pelvisP.clone().lerp(J.chestP, 0.35) : J.chestP;
    const tg = [p.x, p.y, p.z].map((v) => +v.toFixed(3));
    const did = tr.segs.filter((s) => s.t0 >= sh.t - 0.01 && s.t0 <= sh.t + 0.1).map((s) => s.clip.name);
    const off = (tr.severs || []).filter((s) => Math.abs(s.t - sh.t) < 0.1).map((s) => `${s.part} off at the ${s.at}`);
    console.log(`  ${sh.t.toFixed(1).padStart(5)}s  ${sh.actor} -> ${sh.on.padEnd(4)} ${(sh.zone + (sh.side ? " " + sh.side : "")).padEnd(11)} ${did.length ? did.join(", ") : "jolt, walks on"}${off.length ? "  [" + off.join(", ") + "]" : ""}  @ ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`);
    sh.target = tg;
    aims[sh.actor][counts[sh.actor]++].target = tg;
  }
  const track = tracks.get("pa1");
  const framing = t => {
    const p = worldJoints(track, evalTrack(track, t)).pelvisP;
    return [[p.x - 2.65, 1.42, p.z + 1.95], [p.x, 1.01, p.z]];
  };
  const approach = shots[0].t;
  const start = framing(0), hold = framing(approach), end = framing(shots[3].t);
  scene.camera.shots.unshift(
    { ...cam(0, approach, ...start, ...hold, 34), ease: "linear" },
    cam(approach, CUTS[0], ...hold, ...end, 34)
  );
}

ensureDir(OUT);
const write = (name, data) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(data, null, 1) + "\n", "utf8");
write("world.json", world);
write("cast.json", cast);
write("scene.json", scene);
console.log(`[H3 SHOT TEST] wrote ${OUT} (${DURATION}s, ${Object.keys(cast.actors).length} actors, ${contacts.length} contacts, ${shots.length} shots)`);
