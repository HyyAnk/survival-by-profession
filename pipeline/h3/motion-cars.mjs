// Writes the H3 FX cluster-3 demo stage `episodes/_h3_car_test/` (docs/h3-fx-roadmap.md F7, 2026-12-10):
//   1) a sedan runs into a concrete block: glass bursts forward, sparks, a dust slap, it turns `wrecked`, the bonnet steams;
//   2) the engine catches: grey smoke, then flames under a black column; the paint darkens to soot; the dead come to it;
//   3) the tank goes: a blast, the car turns `burnt`, lifts, rolls over and lands on its roof; the bonnet and a door fly;
//      the dead nearby are thrown (and burn); the wreck burns on;
//   4) a pickup at speed tips onto its side and slides on, sparks off the door panels; 5) a wide of the street after.
//   node pipeline/h3/motion-cars.mjs     then: node pipeline/h3/build.mjs episodes/_h3_car_test --skip-check
//                                          node pipeline/h3/snapshot.mjs episodes/_h3_car_test --at "1.5,2.7,4.5,8,11,14.9,15.4,16.2,18.5,19.6,20.5,23"
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, ensureDir } from "../lib/common.mjs";

const ENGINE = path.join(ROOT, "channel", "h3", "engine");
const imp = (f) => import(pathToFileURL(path.join(ENGINE, f)).href);
const { getClip } = await imp("clips/index.js");
const { dimsForRig } = await imp("motion-ik.js");

const OUT = path.join(ROOT, "episodes", "_h3_car_test");
const R = Math.PI / 2;
const DURATION = 26;
const T_CRASH = 2.6, T_FIRE = 5.2, T_BLAST = 15.0, T_TIP = 19.2;

const Z = ["z1", "z2", "z3", "z4"];
// where each of the dead ends up round the burning car (the block spans z -1.2..1.4 at x -0.3): two by the block ends (thrown
// by the blast), two further out (knocked down)
const ZEND = { z1: [-1.9, 2.1], z2: [-1.5, -1.9], z3: [1.6, 0.9], z4: [2.4, -1.3] };
const ZAT = { z1: [6.5, 3.4], z2: [7.5, -3.2], z3: [9.0, 1.4], z4: [10.5, -1.8] };
const cast = {
  rig: "d",
  actors: {
    you: { height: 1, hoodie: "#a4462e", trousers: "#1c1e23", shoes: "#5d4737", cap: "#1d1f25", expr: "focused" },
    ...Object.fromEntries(Z.map((id, i) => [id, {
      zombie: true, height: 0.97 + (i % 3) * 0.025, expr: "dead_snarl", trousers: ["#2d3548", "#2f3238", "#3a3530"][i % 3], shoes: "#4e3c2f",
      ...[{ shirt: "#8f8676" }, { coat: "#4d5257", hair: "messy_zombie", hairColor: "#282c26" }, { shirt: "#725056" }, { shirt: "#5f6b52" }][i % 4],
    }])),
  },
};

const wall = (pos, size, extra = {}) => ({ type: "wall_box", pos, size, tex: "wallHall", repeat: [Math.max(1, Math.round(Math.max(size[0], size[2]) / 3)), 1], cast: true, ...extra });
const world = {
  name: "H3 FX cluster-3 demo (car crash, engine fire, tank blast + flip, tip over + sparks)",
  background: "#6f7c98",
  fog: { color: "#8a91a3", density: 0.02 },
  look: { mode: "cine", tone: "aces", exposure: 1.05, env: 0.2, ao: { radius: 0.35, intensity: 1 }, bloom: { strength: 0.45, radius: 0.6, threshold: 1.0 }, dof: null, vignette: 0.32 },
  textures: { floorConcrete: { file: "common/floor_concrete.jpg", repeatX: 1, repeatY: 1 }, wallHall: { file: "common/wall_corridor.jpg", repeatX: 1, repeatY: 1 } },
  lights: [
    { type: "hemisphere", sky: "#a9b4cc", ground: "#4a443e", intensity: 0.95 },
    { id: "sun", type: "directional", color: "#ffc28e", intensity: 1.5, pos: [14, 9, 12], target: [-2, 0.5, 0], castShadow: true, shadowSize: 4096, shadowRadius: 3, bounds: [-34, 34, 20, -20], far: 80 },
    { id: "rimCool", type: "directional", color: "#8aa4d8", intensity: 0.6, pos: [-14, 6, -12], target: [0, 1, 0] },
  ],
  fx: {},
  prefabs: [
    { type: "floor_plane", pos: [0, 0, 0], size: [160, 110], tex: "floorConcrete", repeat: [36, 25], color: "#5f636b" },
    // the concrete block the sedan runs into (its face at x = -0.55)
    { type: "wall_box", pos: [-0.3, 0.45, 0.1], size: [0.5, 0.9, 2.6], tex: "wallHall", repeat: [1, 1], color: "#dfe2e6" },
    // building fronts across the street and behind
    wall([-4, 4, -13], [60, 8, 0.3], { cast: false }),
    wall([-4, 4, 18.5], [60, 8, 0.3], { cast: false }),
    wall([-34, 4, 0], [0.3, 8, 25], { cast: false }),
  ],
};

const speedOf = (clipName, id) => {
  const c = getClip(clipName);
  const D = dimsForRig(cast.rig, cast.actors[id]);
  return (c.stride / c.dur) * D.k * D.scale;
};
const actors = {};
// the dead come to the burning car from the right (they shamble on through: the blast throws the near ones)
Z.forEach((id, i) => {
  const [x, z] = ZAT[id], [ex, ez] = ZEND[id], t0 = 4.2 + i * 0.5, arrive = 12.6 + i * 0.5;
  actors[id] = { motion: { start: { pos: [x, z], yaw: -R }, segs: [
    { t0: 0, clip: "z_idle" },
    { t0, clip: "z_shamble", to: [ex, ez], arrive, fade: 0.4 },
    { t0: arrive, clip: "z_idle", face: [-3, 0.1], fade: 0.5 },
  ] } };
});
void speedOf;
actors.you = { motion: { start: { pos: [-6.8, 4.4], yaw: R * 1.5 }, segs: [
  { t0: 0, clip: "idle_alert" },
  // the blast: a jolt back, then down behind the arms until the dust settles, then up watching the fire
  { t0: T_BLAST + 0.05, clip: "startle_back", fade: 0.1 },
  { t0: T_BLAST + 0.9, clip: "cower", fade: 0.35 },
  { t0: T_BLAST + 3.6, clip: "idle_alert", face: [-3, 1.5], fade: 0.6 },
] } };

const sedan = {
  id: "sedan", model: { id: "car", variant: "sedan", seed: 4 }, curve: true, ease: "linear",
  path: [{ t: 0, pos: [-24, 0.1] }, { t: T_CRASH, pos: [-3.45, 0.1], stop: true }],
};
const pickup = {
  id: "pickup", model: { id: "pickup", seed: 2 }, curve: true, ease: "brake", round: 6,
  path: [{ t: 0, pos: [-40, -6.4] }, { t: 16.6, pos: [-40, -6.4] }, { t: T_TIP, pos: [-12, -6.2] }, { t: 21.4, pos: [-3.5, -7.6] }],
};

const cam = (t0, t1, pos0, look0, pos1 = pos0, look1 = look0, fov = 44) => ({ t0, t1, fov, pos0, pos1, look0, look1, ease: "smoothstep" });
const scene = {
  title: "H3 FX cluster-3 demo",
  duration: DURATION,
  capsuleRadius: 0.2,
  audio: {},
  fxWind: [0.35, 0.05],
  camera: {
    fov: 44,
    shots: [
      cam(0, 6.5, [-5.5, 1.5, 10.5], [-6.5, 0.8, 0.0], [-4.6, 1.5, 9.8], [-2.6, 0.9, 0.0], 50),
      cam(6.5, 13.0, [3.2, 1.7, 6.8], [-2.6, 1.1, 0.0], [3.6, 1.7, 6.2], [-2.4, 1.1, 0.0], 44),
      cam(13.0, 17.6, [6.5, 3.0, 15.0], [-2.2, 1.4, 0.8], [6.6, 3.1, 14.6], [-2.2, 1.4, 0.8], 50),
      cam(17.6, 22.4, [-15.5, 2.6, 6.5], [-18.0, 0.7, -6.4], [-13.5, 2.4, 5.6], [-3.5, 0.7, -7.4], 56),
      cam(22.4, DURATION, [9.0, 7.5, 13.5], [-4.0, 0.2, -2.0], [8.6, 7.3, 13.0], [-4.0, 0.2, -2.0], 48),
    ],
  },
  vehicles: [sedan, pickup],
  actors,
  contacts: [],
  shots: [],
  fx: [
    { kind: "car_crash", vehicle: "sedan", t: T_CRASH },
    { kind: "car_fire", vehicle: "sedan", t: T_FIRE, fire: 2.6 },
    { kind: "car_blast", vehicle: "sedan", t: T_BLAST, size: 1.3, flip: { side: "right" }, parts: ["hood", "door_fl"], zones: { r: 2.4, r2: 5.2, r3: 8 }},
    { kind: "car_tip", vehicle: "pickup", t: T_TIP, side: "left", dur: 0.75 },
    { kind: "motes", type: "ash", box: [-12, -6, 8, 8], y: [0.1, 4.5], n: 110, t: T_BLAST + 0.3 },
  ],
};

ensureDir(OUT);
const write = (name, data) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(data, null, 1) + "\n", "utf8");
write("world.json", world);
write("cast.json", cast);
write("scene.json", scene);
console.log(`[H3 CAR TEST] wrote ${OUT} (${DURATION}s, ${Object.keys(cast.actors).length} actors, ${scene.fx.length} fx events)`);
