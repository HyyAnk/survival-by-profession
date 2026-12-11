// Writes the H3 FX F8 + F5 skylight demo stage `episodes/_h3_water_test/` (docs/h3-fx-roadmap.md §7, §10):
//   Shot 1 (0–4.8 s): Room 1 — hero uses fire extinguisher (`ext_ram` knockdown + `spray` powder cone putting out fire and
//     blinding an incoming zombie) while ally `douse`s a second flame with water bucket; both fires die with steam bursts + wet floor puddle.
//   Shot 2 (4.8–10.0 s): Atrium — burning pile + dense `room_smoke` makes worker cough; ceiling `sprinkler` turns on,
//     douses the fire, thins the smoke (worker stops coughing); meanwhile a zombie on the roof steps onto a skylight glass
//     pane and triggers `fall_through`, shattering the skylight downward and crashing onto the wet floor.
//   Shot 3 (10.0–16.4 s): Outdoor plaza — sky shifts to rain (puts out the open outdoor fire while covered canopy fire burns);
//     pressurized horizontal `steam` pipe blasts out of the brick wall; firefighter `hose` linked to a `fire_engine` puts out
//     a barrel fire; a `water_cannon` vehicle sweeps its turret stream, knocking down charging zombies.
//   Shot 4 (16.4–21.0 s): Foreground — `douse` variants (`blanket`, `dirt`, `stomp`) smother the remaining embers cleanly.
//
//   node pipeline/h3/motion-water.mjs
//   node pipeline/h3/validate.mjs episodes/_h3_water_test
//   node pipeline/h3/build.mjs episodes/_h3_water_test
//   node pipeline/h3/snapshot.mjs episodes/_h3_water_test --at "1.3,3.2,5.3,6.6,8.0,12.2,14.2,17.2,19.0"
import fs from "node:fs";
import path from "node:path";
import { ROOT, ensureDir } from "../lib/common.mjs";

const OUT = path.join(ROOT, "episodes", "_h3_water_test");
const R = Math.PI / 2;
const DURATION = 21.0;

const cast = {
  rig: "d",
  actors: {
    you: { height: 1.0, hoodie: "#2b5b84", trousers: "#1e232a", shoes: "#4d3c30", cap: "#1a2433", extinguisher: true, expr: "focused" },
    ally: { height: 0.98, coat: "#8e4d32", trousers: "#22252b", shoes: "#3c2f27", bucket: true, expr: "focused" },
    worker: { height: 0.99, shirt: "#8b9398", vest: "#d4882a", trousers: "#232a32", shoes: "#3b2f27", helmet: "#e2b838", expr: "grim" },
    ff: { height: 1.02, coat: "#24272c", vest: "#d49a2a", trousers: "#202328", shoes: "#1e1c1a", fire_helmet: "#c83828", expr: "focused" },
    helper1: { height: 0.97, shirt: "#6b7b5e", trousers: "#23272c", shoes: "#403227", hair: "sleek_bob", hairColor: "#2c221e", expr: "focused" },
    helper2: { height: 1.0, shirt: "#7d6852", trousers: "#22252b", shoes: "#3d3026", expr: "focused" },
    z1: { zombie: true, height: 0.98, shirt: "#7e7a6d", trousers: "#2d3544", shoes: "#3f3229", expr: "dead_snarl" },
    z2: { zombie: true, height: 0.99, coat: "#4b5156", trousers: "#2c3138", shoes: "#3b2f27", hair: "messy_zombie", hairColor: "#262a24", expr: "dead_snarl" },
    z3: { zombie: true, height: 1.0, shirt: "#755258", trousers: "#2d333c", shoes: "#3b2f27", expr: "dead_snarl" },
    z4: { zombie: true, height: 0.97, shirt: "#5e6a51", trousers: "#2f3238", shoes: "#46372c", expr: "dead_snarl" },
    z5: { zombie: true, height: 1.0, shirt: "#6a5f58", trousers: "#2d323a", shoes: "#3b2f27", expr: "dead_snarl" },
  },
};

const world = {
  name: "H3 FX F8 Water vs Fire + F5 Skylight Fall-Through Demo",
  sky: {
    lights: true,
    dome: true,
    ground: true,
    sun: { shadow: true, bounds: 34, size: 2048, center: [8, 0, 0] },
    precip: { radius: 22, floor: 0, splash: true },
    shelter: [[-10.4, -4.4, -1.6, 4.4], [-1.6, -4.4, 8.4, 4.4], [11.8, 2.6, 15.4, 5.4]],
    keys: [
      { t: 0, time: "afternoon", weather: "cloudy" },
      { t: 9.8, time: "evening", weather: "cloudy" },
      { t: 10.8, time: "evening", weather: "rain", rain: 1.7, wet: 1.0 },
    ],
  },
  look: { mode: "cine", tone: "aces", exposure: 1.05, env: 0.25, ao: { radius: 0.35, intensity: 0.9 }, bloom: { strength: 0.45, radius: 0.55, threshold: 1.0 }, dof: null, vignette: 0.28 },
  textures: { floorConcrete: { file: "common/floor_concrete.jpg", repeatX: 1, repeatY: 1 }, wallHall: { file: "common/wall_corridor.jpg", repeatX: 1, repeatY: 1 } },
  lights: [
    { id: "room1Lamp", type: "point", color: "#ffd7a6", intensity: 4.5, distance: 12, pos: [-6.0, 3.0, 0.2] },
    { id: "atriumLamp", type: "point", color: "#ffe1ba", intensity: 4.2, distance: 12, pos: [4.0, 2.9, 1.5] },
  ],
  fx: {},
  prefabs: [
    { type: "floor_plane", pos: [8, 0, 0], size: [120, 90], tex: "floorConcrete", repeat: [26, 20], color: "#58606c" },
    // Zone 1: Extinguisher room (x: -10..-2, z: -4..4)
    { id: "w_r1_back", type: "wall_box", pos: [-6, 1.7, -4], size: [8, 3.4, 0.2], tex: "wallHall", repeat: [3, 1], cast: true },
    { id: "w_r1_left", type: "wall_box", pos: [-10, 1.7, 0], size: [0.2, 3.4, 7.6], tex: "wallHall", repeat: [3, 1], cast: true },
    { id: "w_r1_div", type: "wall_box", pos: [-2, 1.7, 0], size: [0.2, 3.4, 7.6], tex: "wallHall", repeat: [3, 1], openings: [{ x: 0, width: 1.6, height: 2.3 }], cast: true },
    { id: "r_r1", type: "wall_box", pos: [-6, 3.55, 0], size: [8.4, 0.18, 8.4], color: "#3d434c", cast: true },
    // Zone 2: Sprinkler atrium with glass skylight opening at [4, 3.3, 0] (x: 0..8, z: -4..4)
    { id: "w_r2_back", type: "wall_box", pos: [4, 1.7, -4], size: [8, 3.4, 0.2], tex: "wallHall", repeat: [3, 1], cast: true },
    { id: "w_r2_right", type: "wall_box", pos: [8, 1.7, 0], size: [0.2, 3.4, 7.6], tex: "wallHall", repeat: [3, 1], openings: [{ x: 0, width: 1.6, height: 2.3 }], cast: true },
    { id: "r_r2_n", type: "wall_box", pos: [4, 3.35, -2.55], size: [7.8, 0.14, 2.95], color: "#3e444e", cast: true },
    { id: "r_r2_s", type: "wall_box", pos: [4, 3.35, 2.55], size: [7.8, 0.14, 2.95], color: "#3e444e", cast: true },
    { id: "r_r2_w", type: "wall_box", pos: [1.4, 3.35, 0], size: [2.6, 0.14, 1.9], color: "#3e444e", cast: true },
    { id: "r_r2_e", type: "wall_box", pos: [6.6, 3.35, 0], size: [2.6, 0.14, 1.9], color: "#3e444e", cast: true },
    // Zone 3: Canopy shelter on plaza (covers fire_sheltered at [13.5, 4.0])
    { id: "canopy_roof", type: "wall_box", pos: [13.6, 2.75, 4.0], size: [3.4, 0.14, 2.4], color: "#4e5662", cast: true },
    { id: "canopy_p1", type: "wall_box", pos: [12.1, 1.32, 5.05], size: [0.16, 2.64, 0.16], color: "#363c44", cast: true },
    { id: "canopy_p2", type: "wall_box", pos: [15.1, 1.32, 5.05], size: [0.16, 2.64, 0.16], color: "#363c44", cast: true },
  ],
};

const actors = {
  you: {
    motion: {
      start: { pos: [-7.4, -0.6], yaw: R },
      segs: [
        { t0: 0, clip: "walk", to: [-6.7, -0.8], arrive: 0.7 },
        { t0: 0.7, clip: "idle_alert", face: "z1", fade: 0.2 },
        { t0: 1.9, clip: "ext_spray", face: [-5.4, -1.6], fade: 0.25 },
        { t0: 3.0, clip: "ext_spray_high", face: "z5", fade: 0.25 },
        { t0: 4.5, clip: "idle_alert", fade: 0.35 },
      ],
    },
  },
  z1: {
    motion: {
      start: { pos: [-1.4, 0.0], yaw: -R },
      segs: [
        { t0: 0, clip: "z_shamble", to: [-4.9, -0.4], arrive: 2.0 },
        { t0: 2.0, clip: "z_idle", face: "you", fade: 0.3 },
      ],
    },
  },
  ally: {
    motion: {
      start: { pos: [-6.8, 1.8], yaw: R },
      segs: [
        { t0: 0, clip: "walk", to: [-5.9, 1.3], arrive: 1.2 },
        { t0: 1.2, clip: "idle_alert", face: [-5.0, 1.2], fade: 0.2 },
        { t0: 2.4, douse: { with: "water", target: [-5.0, 0, 1.2] }, fade: 0.2 },
        { t0: 3.6, clip: "idle_alert", fade: 0.3 },
        { t0: 15.8, clip: "walk", to: [13.2, -3.5], arrive: 17.4 },
        { t0: 17.4, douse: { with: "stomp", target: [14.0, 0, -3.8] }, fade: 0.2 },
        { t0: 18.8, clip: "idle_alert", fade: 0.3 },
      ],
    },
  },
  worker: {
    motion: {
      start: { pos: [2.4, 1.1], yaw: R },
      segs: [
        { t0: 0, clip: "idle_alert", face: [4.0, 1.4] },
        { t0: 7.4, clip: "crouch", face: [4.0, 0.0], fade: 0.35 },
      ],
    },
  },
  z2: {
    motion: {
      start: { pos: [1.6, 0.0], y: 3.42, yaw: R },
      segs: [
        { t0: 0, clip: "z_shamble", y: 3.42, to: [4.6, 0.0], arrive: 7.2 },
      ],
    },
  },
  ff: {
    motion: {
      start: { pos: [12.4, 1.6], yaw: R },
      segs: [
        { t0: 0, clip: "idle_alert", face: [16.5, 2.5] },
        { t0: 11.2, hose: { target: [16.5, 0.4, 2.5], vehicle: "truck" }, fade: 0.25 },
        { t0: 15.8, clip: "idle_alert", fade: 0.35 },
      ],
    },
  },
  z3: {
    motion: {
      start: { pos: [16.5, -0.2], yaw: R },
      segs: [
        { t0: 0, clip: "z_idle" },
        { t0: 10.6, clip: "z_chase", to: [22.2, 0.4], arrive: 14.8, fade: 0.3 },
      ],
    },
  },
  z4: {
    motion: {
      start: { pos: [17.0, -1.1], yaw: R },
      segs: [
        { t0: 0, clip: "z_idle" },
        { t0: 11.2, clip: "z_chase", to: [22.4, -0.6], arrive: 15.5, fade: 0.3 },
      ],
    },
  },
  z5: {
    motion: {
      start: { pos: [-2.6, 0.9], yaw: -R },
      segs: [
        { t0: 0, clip: "z_idle", face: "you" },
        { t0: 1.8, clip: "z_chase", to: [-4.4, 0.5], arrive: 3.1, fade: 0.25 },
      ],
    },
  },
  helper1: {
    motion: {
      start: { pos: [17.1, -3.5], yaw: R },
      segs: [
        { t0: 0, clip: "idle_alert", face: [18.0, -3.6] },
        { t0: 16.6, douse: { with: "blanket", target: [18.0, 0, -3.6] }, fade: 0.2 },
        { t0: 18.0, clip: "idle_alert", fade: 0.3 },
      ],
    },
  },
  helper2: {
    motion: {
      start: { pos: [15.0, -4.1], yaw: R },
      segs: [
        { t0: 0, clip: "idle_alert", face: [15.8, -4.2] },
        { t0: 17.1, douse: { with: "dirt", target: [15.8, 0, -4.2] }, fade: 0.2 },
        { t0: 18.5, clip: "idle_alert", fade: 0.3 },
      ],
    },
  },
};

const contacts = [
  { kind: "attack", t: 1.3, by: "you", on: "z1", move: "ext_ram", result: "knockdown", after: "idle_alert" },
];

const vehicles = [
  { id: "truck", yaw: 0.4, model: { id: "emergency", variant: "fire_engine" }, path: [{ t: 0, pos: [10.6, -4.6] }] },
  { id: "wc", model: { id: "emergency", variant: "water_cannon" }, path: [{ t: 0, pos: [29.2, -0.4], yaw: -R }, { t: DURATION, pos: [28.4, -0.4], yaw: -R, stop: true }] },
];

const fx = [
  // Shot 1: Extinguisher + Water Bucket Douse
  { kind: "fire", at: [-5.4, 0, -1.6], t: 0, until: 4.8, w: 1.0, h: 1.3 },
  { kind: "spray", by: "you", target: [[2.0, [-5.4, 0.35, -1.6]], [3.0, [-5.4, 0.35, -1.6]], [3.2, { actor: "z5", dy: 1.35 }], [4.4, { actor: "z5", dy: 1.35 }]], agent: "powder", t: 2.0, until: 4.4 },
  { kind: "fire", at: [-5.0, 0, 1.2], t: 0, until: 4.8, w: 0.7, h: 1.0 },
  { kind: "douse", with: "water", by: "ally", target: [-5.0, 0, 1.2], t: 2.4 },
  // Shot 2: Atrium Sprinkler + Room Smoke + Skylight Fall-Through
  { kind: "fire", at: [4.2, 0, 1.4], t: 3.5, until: 10.2, w: 1.2, h: 1.4, grow: 0.5 },
  { kind: "room_smoke", box: [0.3, -3.7, 7.7, 3.7], from: [4.2, 1.4], t: 3.6, pre: 2.4, fill: 6.5, ceil: 3.2, low: 1.15, until: 10.2 },
  { kind: "sprinkler", heads: [[2.5, 3.22, -0.8], [5.4, 3.22, 1.1]], t: 5.7, until: 10.2, r: 3.0 },
  { kind: "glass", skylight: true, at: [4.0, 3.3, 0.0], w: 2.2, h: 1.8, yaw: 0, by: "z2", ground: 0, land: "front", power: 1.1 },
  // Shot 3: Rain outdoor suppression vs sheltered canopy fire, Hose, Water Cannon, Directional Steam
  { kind: "fire", at: [16.0, 0, -2.5], t: 8.5, until: 19.0, w: 1.1, h: 1.3 },
  { kind: "fire", at: [13.5, 0, 4.0], t: 8.5, until: 19.0, w: 0.9, h: 1.2, covered: true },
  { kind: "fire", at: [16.5, 0, 2.5], t: 9.0, until: 19.0, w: 1.0, h: 1.3, rainDouse: false },
  { kind: "hose", by: "ff", vehicle: "truck", target: [16.5, 0.4, 2.5], t: 11.3, until: 15.6 },
  { kind: "water_cannon", vehicle: "wc", target: [[12.6, [20.5, 0.9, 0.2]], [14.2, [19.2, 0.9, -0.5]], [16.0, [20.8, 0.9, 0.6]]], t: 12.6, until: 16.2 },
  { kind: "steam", at: [8.15, 1.35, -2.0], dir: [1, 0.08, 0.12], speed: 6.5, spread: 0.22, t: 10.4, until: 16.0 },
  // Shot 4: Douse variants (blanket, dirt, stomp)
  { kind: "fire", at: [18.0, 0, -3.6], t: 14.5, until: 20.5, w: 0.7, h: 0.9, rainDouse: false },
  { kind: "douse", with: "blanket", by: "helper1", target: [18.0, 0, -3.6], t: 16.7 },
  { kind: "fire", at: [15.8, 0, -4.2], t: 14.5, until: 20.5, w: 0.7, h: 0.9, rainDouse: false },
  { kind: "douse", with: "dirt", by: "helper2", target: [15.8, 0, -4.2], t: 17.1 },
  { kind: "fire", at: [14.0, 0, -3.8], t: 14.5, until: 20.5, w: 0.45, h: 0.55, rainDouse: false },
  { kind: "douse", with: "stomp", by: "ally", target: [14.0, 0, -3.8], t: 17.4 },
];

const cam = (t0, t1, pos0, look0, pos1 = pos0, look1 = look0, fov = 44) => ({ t0, t1, fov, pos0, pos1, look0, look1, ease: "smoothstep" });
const scene = {
  title: "H3 FX F8 water + skylight demo",
  duration: DURATION,
  capsuleRadius: 0.2,
  audio: {},
  fxWind: [0.35, 0.05],
  camera: {
    fov: 44,
    shots: [
      // Shot 1: Room 1 ext_ram + spray + water bucket douse
      cam(0, 4.8, [-6.0, 2.3, 6.2], [-5.4, 0.9, -0.3], [-5.8, 2.2, 5.8], [-5.3, 0.9, -0.4], 45),
      // Shot 2: Atrium smoke + sprinkler + skylight fall_through
      cam(4.8, 10.0, [4.2, 2.5, 7.2], [3.9, 1.5, 0.2], [4.0, 2.3, 6.8], [3.9, 1.2, 0.1], 48),
      // Shot 3: Outdoor rain, steam jet, firefighter hose, water cannon knocking zombies
      cam(10.0, 16.4, [15.8, 4.6, 12.6], [18.8, 1.2, 0.0], [17.2, 4.4, 12.2], [19.2, 1.1, 0.0], 48),
      // Shot 4: Foreground douse (blanket, dirt, stomp)
      cam(16.4, DURATION, [16.0, 2.3, -8.4], [16.0, 0.5, -3.8], [16.3, 2.2, -8.0], [16.0, 0.5, -3.8], 44),
    ],
  },
  actors,
  contacts,
  shots: [],
  vehicles,
  fx,
  overlays: {
    situationBars: [
      { t0: 0.3, t1: 4.3, location: "STORAGE BAY", label: "EXTINGUISHER & DOUSE" },
      { t0: 5.1, t1: 9.5, location: "ATRIUM", label: "SPRINKLER & SKYLIGHT" },
      { t0: 10.4, t1: 15.8, location: "PLAZA", label: "RAIN, HOSE & WATER CANNON" },
      { t0: 16.6, t1: 20.5, location: "PLAZA SOUTH", label: "BLANKET, DIRT & STOMP" },
    ],
  },
};

ensureDir(OUT);
const write = (name, data) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(data, null, 2) + "\n", "utf8");
write("world.json", world);
write("cast.json", cast);
write("scene.json", scene);
console.log(`[H3 WATER TEST] wrote ${OUT} (${DURATION}s, ${Object.keys(cast.actors).length} actors, ${scene.fx.length} fx events)`);
