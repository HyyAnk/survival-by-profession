// Writes the H3 hazard test stage `episodes/_h3_hazard_test/`: the fall system with the things that do the hitting —
//   1) VEHICLES (scene.vehicles): a car from the front, a van from behind, a pickup from the side
//   2) a LEG shot from under one of the dead: it crawls on after its prey; the shot that ends it where it lies
//   3) STAIRS (head over heels down a flight) and a RAIL (over backward and over forward, with and without a drop)
//   node pipeline/h3/motion-hazards.mjs     then build + render like any stage
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, ensureDir } from "../lib/common.mjs";

const ENGINE = path.join(ROOT, "channel", "h3", "engine");
const imp = (f) => import(pathToFileURL(path.join(ENGINE, f)).href);
const { getClip } = await imp("clips/index.js");
const { dimsForRig } = await imp("motion-ik.js");
const { compileSceneTracks, evalTrack, worldJoints } = await imp("motion-track.js");

const OUT = path.join(ROOT, "episodes", "_h3_hazard_test");
const R = Math.PI / 2;
const DURATION = 30;
const CUT = [9.2, 18.6];

const cast = {
  rig: "d",
  actors: {
    gun: { height: 1, hoodie: "#3a3e47", trousers: "#1c1e23", shoes: "#5d4737", cap: "#1d1f25", backpack: "#4b4737", pistol: true, expr: "focused" },
    lt: { height: 0.99, coat: "#4a4038", trousers: "#1c1e23", shoes: "#3b2f27", hair: "crop", hairColor: "#2a2422", expr: "panic" },
    ...Object.fromEntries(["zv1", "zv2", "zv3", "zc1", "zc2", "zt1", "zr1", "zr2", "zr3"].map((id, i) => [id, {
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
    { type: "floor_plane", pos: [18, 0, 0], size: [120, 60], tex: "floorConcrete", repeat: [28, 14], color: "#566070" },
    { type: "wall_box", pos: [18, 5, -18], size: [120, 10, 0.2], tex: "wallHall", repeat: [16, 2] },
    // scene 3: a landing 2.4 m up with a flight of eight steps down (+x), and a balcony 2.4 m up with a rail on its edge
    { type: "wall_box", pos: [34.5, 1.2, 0.6], size: [3, 2.4, 3.2], tex: "wallHall", repeat: [1, 1] },
    ...Array.from({ length: 7 }, (_, i) => ({ type: "wall_box", pos: [36.2 + i * 0.4, (2.4 - (i + 1) * 0.3) / 2, 0.6], size: [0.4, 2.4 - (i + 1) * 0.3, 3.2], tex: "wallHall", repeat: [1, 1] })),
    { type: "wall_box", pos: [45.5, 1.2, 0.8], size: [3, 2.4, 3.6], tex: "wallHall", repeat: [1, 1] },
    { type: "wall_box", pos: [46.96, 2.9, 0.8], size: [0.06, 1.0, 3.6], tex: "wallHall", repeat: [1, 1] },
    // a rail on the ground
    { type: "wall_box", pos: [52.3, 0.5, 0.6], size: [0.06, 1.0, 2.4], tex: "wallHall", repeat: [1, 1] },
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
const vehicles = [];
const stand = (id, x, z, yaw, clip = "z_idle", y) => (actors[id] = { motion: { start: { pos: [x, z], yaw, ...(y != null ? { y } : {}) }, segs: [{ t0: 0, clip }] } });
const dimsOf = (id) => dimsForRig(cast.rig, cast.actors[id]);

// --- 1) VEHICLES: the fall happens the moment the front of the vehicle reaches the body (no time given), the body is
// thrown the way the vehicle travels, as far as its speed says. The driver brakes hard on the hit (path knot = the
// hit, then a "brake" leg short enough that the bumper stops before the body it threw): three lanes, apart in x
// a car into one that faces it: folded over the bonnet, thrown onto its back
vehicles.push({ id: "car", type: "car", color: "#8a2f2a", ease: "brake", path: [{ t: 0, pos: [-16, 0.5] }, { t: 1.2, pos: [-16, 0.5] }, { t: 2.31, pos: [-6.1, 0.5] }, { t: 2.92, pos: [-3.4, 0.5] }] });
stand("zv1", -4.0, 0.5, -R);
contacts.push({ kind: "fall", actor: "zv1", zone: "torso", from: { vehicle: "car" } });
// a van into one from behind: thrown forward onto its front
vehicles.push({ id: "van", type: "van", color: "#c9c4b6", ease: "brake", path: [{ t: 0, pos: [22, -3.6] }, { t: 3.4, pos: [22, -3.6] }, { t: 4.67, pos: [11.35, -3.6] }, { t: 5.1, pos: [9.55, -3.6] }] });
actors.zv2 = { motion: { start: { pos: [9.6, -3.6], yaw: -R }, segs: [{ t0: 0, clip: "z_idle" }, { t0: 3.6, clip: "z_shamble", to: [4.0, -3.6], arrive: 12, through: true, fade: 0.4 }] } };
contacts.push({ kind: "fall", actor: "zv2", zone: "torso", from: { vehicle: "van" } });
// a pickup into one that stands side-on: thrown sideways
vehicles.push({ id: "pickup", type: "pickup", color: "#2f4a63", ease: "brake", path: [{ t: 0, pos: [-16, 4.2] }, { t: 5.4, pos: [-16, 4.2] }, { t: 7.34, pos: [1.5, 4.2] }, { t: 7.89, pos: [4.0, 4.2] }] });
stand("zv3", 4.0, 4.2, 0);
contacts.push({ kind: "fall", actor: "zv3", zone: "torso", from: { vehicle: "pickup" } });

// --- 2) a LEG is shot from under it: it does not get up — it CRAWLS on after its prey
const GUN = [20, 0.5];
const charge = (id, x, z, t0) => (actors[id] = { motion: { start: { pos: [x, z], yaw: -R }, segs: [{ t0: 0, clip: "z_idle" }, { t0, clip: "z_run", to: { actor: "gun", gap: 0.7, at: t0 }, arrive: t0 + (x - GUN[0] - 0.7) / 3.2 + 0.5, through: true, fade: 0.35 }] } });
charge("zc1", 28.5, 0.1, 9.6);
charge("zc2", 31.5, -3.0, 10.2);
const aim = [];
const fire = (t, id, zone, where) => {
  shots.push({ t, actor: "gun", target: where, on: id, zone });
  aim.push({ t0: t - 0.6, t1: t + 0.25, target: [where[0], where[1], where[2]], fade: 0.25, fadeOut: 0.2 });
  contacts.push({ kind: "fall", t: t + 0.03, actor: id, cause: "shot", zone, from: GUN, side: "R" });
};
fire(10.9, "zc1", "leg", [25.6, 0.4, 0.2]);
fire(11.75, "zc2", "leg", [27.4, 0.4, -2.6]);
fire(15.6, "zc1", "head", [22.6, 0.3, 0.3]); // it has crawled close: the shot that ends it, where it lies
actors.gun = {
  motion: {
    start: { pos: GUN, yaw: R },
    segs: [{ t0: 0, clip: "idle_alert" }],
    upper: [{ t0: 9.3, clip: "pistol_draw", fade: 0.12 }, { t0: 10.16, clip: "pistol_aim", fade: 0.08 }, { t0: CUT[1] - 0.3, clip: "pistol_low", fade: 0.5 }],
    aim,
  },
};

// --- 3) STAIRS and a RAIL
const TOP = 2.4;
// shoved at the head of a flight: head over heels to the bottom (the dead get up; so does the living one, slower)
stand("zt1", 35.7, 0.0, R, "z_idle", TOP);
contacts.push({ kind: "fall", t: 19.4, actor: "zt1", cause: "stairs", from: [34.7, 0.0], toPos: [39.9, 0.0], toY: 0 });
stand("lt", 35.7, 1.3, R, "idle_alert", TOP);
contacts.push({ kind: "fall", t: 21.0, actor: "lt", cause: "stairs", from: [34.7, 1.3], toPos: [39.9, 1.3], toY: 0 });
// a balcony rail: driven back against it — over backward, down 2.4 m; and one that runs at it — over forward
stand("zr1", 46.55, -0.5, -R, "z_idle", TOP);
contacts.push({ kind: "fall", t: 23.2, actor: "zr1", cause: "rail", from: [45.5, -0.5], to: 0 });
actors.zr2 = { motion: { start: { pos: [44.6, 2.0], yaw: R, y: TOP }, segs: [{ t0: 0, clip: "z_idle" }, { t0: 24.2, clip: "z_run", to: [46.5, 2.0], arrive: 25.1, through: true, fade: 0.3 }] } };
contacts.push({ kind: "fall", t: 25.1, actor: "zr2", cause: "rail", dir: "front", from: [44.6, 2.0], to: 0 });
// a rail on the ground: over it and down on the other side
stand("zr3", 51.9, 0.6, -R);
contacts.push({ kind: "fall", t: 26.6, actor: "zr3", cause: "rail", from: [50.9, 0.6] });

const scene = {
  title: "H3 hazard test",
  duration: DURATION,
  capsuleRadius: 0.2,
  audio: {},
  primaryShooter: "gun",
  vehicles,
  camera: {
    fov: 40,
    shots: [
      cam(0, CUT[0], [2.2, 4.6, 14.2], [2.6, 0.6, 0.2], [2.8, 4.2, 13.4], [3.0, 0.6, 0.2]),
      cam(CUT[0], CUT[1], [24.0, 3.3, 8.6], [24.4, 0.5, -0.6], [23.4, 3.0, 7.8], [23.6, 0.5, -0.6]),
      cam(CUT[1], 22.8, [40.2, 2.4, 8.6], [37.4, 1.3, 0.6], [39.8, 2.1, 8.0], [37.6, 1.1, 0.6]),
      cam(22.8, DURATION, [50.6, 2.6, 9.6], [48.4, 1.3, 0.8], [50.2, 2.3, 9.0], [48.6, 1.2, 0.8]),
    ],
  },
  actors,
  contacts,
  shots,
};

// every round goes where the body really is at that moment (its knee for a leg shot, its head for a head shot): the
// stage is compiled once with the rough targets above, the points are read off the tracks, and written back
{
  const entries = Object.entries(cast.actors);
  const tracks = compileSceneTracks(scene, entries, (id, cfg) => dimsForRig(cfg.rig ?? cast.rig, cfg));
  shots.forEach((sh, i) => {
    const tr = tracks.get(sh.on), J = worldJoints(tr, evalTrack(tr, sh.t));
    const p = sh.zone === "head" ? J.headP : sh.zone === "leg" ? J.knRP : J.chestP;
    const tg = [p.x, p.y, p.z].map((v) => +v.toFixed(3));
    sh.target = tg;
    aim[i].target = tg;
    delete sh.on;
    delete sh.zone;
  });
}

ensureDir(OUT);
const write = (name, data) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(data, null, 1) + "\n", "utf8");
write("world.json", world);
write("cast.json", cast);
write("scene.json", scene);
console.log(`[H3 HAZARD TEST] wrote ${OUT} (${DURATION}s, ${Object.keys(cast.actors).length} actors, ${vehicles.length} vehicles, ${contacts.length} contacts)`);
