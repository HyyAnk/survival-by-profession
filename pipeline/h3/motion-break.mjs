// Writes the H3 breakables demo stage `episodes/_h3_break_test/` (docs/h3-fx-roadmap.md F5): a dusk courtyard in front of
// a brick building —
//   ~0.9 s a hit cracks the shop window, 1.6 s it bursts out (Voronoi shards round the hit, jagged pieces stay in the frame,
//         the rest land flat and glint)
//   4.5 s a breaching charge blows the side door off its frame: it tips, slaps flat, slides; splinters, hinge sparks, dust;
//         one of the dead walks out through the empty frame
//   7.5 s a charge breaches the brick wall from the floor up: bricks fly into the yard, dust rolls out; the dead come through
//   12.6–15 s something inside batters the wall: the hole grows hit by hit (wall_break hits)
//   15.8–17.2 s the boards nailed over a doorway snap one by one; one of the dead walks out
//   a zombie walks through a free-standing glass panel (glass by: actor), a glass sheet tips over whole and shatters (sheet)
//   node pipeline/h3/motion-break.mjs     then: node pipeline/h3/build.mjs episodes/_h3_break_test --skip-check
//                                            node pipeline/h3/snapshot.mjs episodes/_h3_break_test --at "1.2,2.6,4.9,8.3,14,17.5,19.5"
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, ensureDir } from "../lib/common.mjs";

const ENGINE = path.join(ROOT, "channel", "h3", "engine");
const imp = (f) => import(pathToFileURL(path.join(ENGINE, f)).href);
const { getClip } = await imp("clips/index.js");
const { dimsForRig } = await imp("motion-ik.js");

const OUT = path.join(ROOT, "episodes", "_h3_break_test");
const R = Math.PI / 2;
const DURATION = 25;
const GLASS = { t: 1.6, crackAt: 0.9 }, DOOR = { t: 4.5 }, WALL = { t: 7.5, x: -6 };
const BATTER = { x: -13.2, hits: [12.6, 13.4, 14.2, 15.0] }, BOARDS = { x: -10.7, hits: [15.8, 16.5, 17.2] };
const PANEL = { at: [-13.0, 1.4] }, SHEET = { at: [-8.6, 2.8], t: 18.4 };
// a skylight on a post canopy (the wall charge's blast breaks it) · a free-standing window wall that `you` vaults through
const CANOPY = { x: -8.2, z: -2.5, y: 1.75, w: 1.5, d: 1.1 }, WIN = { x: 1.8, z: 6.2, t0: 21.0 };

const Z = (id, i, extra = {}) => ({ zombie: true, height: 0.96 + (i % 3) * 0.02, expr: "dead_snarl", trousers: ["#2d3548", "#2f3238", "#3a3530"][i % 3], shoes: "#4e3c2f", blast: false,
  ...[{ shirt: "#8f8676" }, { coat: "#4d5257", hair: "messy_zombie", hairColor: "#282c26" }, { shirt: "#725056", hair: "curly_bun", hairColor: "#1d1714" }, { shirt: "#5f6b52" }][i % 4], ...extra });
const cast = {
  rig: "d",
  actors: {
    you: { height: 1, hoodie: "#a4462e", trousers: "#1c1e23", shoes: "#5d4737", cap: "#1d1f25", backpack: "#4b4737", pistol: true, expr: "focused", blast: false },
    z1: Z("z1", 0), z2: Z("z2", 1), z3: Z("z3", 2), z4: Z("z4", 3), z5: Z("z5", 1),
  },
};

// brick texture: one tile = 0.9 m x 0.6 m of wall (pipeline/h3/make-brick-texture.mjs)
const WALL_H = 3, TH = 0.25, BRICK_RGB = [0.25, 0.075, 0.045];
const wall = (id, pos, size, extra = {}) => {
  return { type: "wall_box", id, pos, size, tex: "brickWall", tile: [0.9, 0.6], color: "#ffffff", cast: true, collider: "solid", ...extra };
};
const world = {
  name: "H3 breakables demo (dusk courtyard, brick building)",
  background: "#0b1018",
  fog: { color: "#121a26", density: 0.026 },
  look: { mode: "cine", tone: "aces", exposure: 1.1, env: 0.15, ao: { radius: 0.35, intensity: 1 }, bloom: { strength: 0.45, radius: 0.6, threshold: 1.0 }, dof: null, vignette: 0.34 },
  textures: {
    floorConcrete: { file: "common/floor_concrete.jpg", repeatX: 1, repeatY: 1 },
    woodDoor: { file: "common/wood_panel.jpg", repeatX: 1, repeatY: 1 },
    brickWall: { file: "common/brick_wall.jpg", repeatX: 1, repeatY: 1 },
  },
  lights: [
    { type: "hemisphere", sky: "#6d84b0", ground: "#1d2028", intensity: 0.7 },
    { id: "sun", type: "directional", color: "#ffc59a", intensity: 1.5, pos: [-10, 9, 12], target: [-5, 0.8, -2], castShadow: true, shadowSize: 4096, shadowRadius: 3, bounds: [-20, 20, 16, -16], far: 48 },
    { id: "rimCool", type: "directional", color: "#7fa6ff", intensity: 0.9, pos: [10, 5, -10], target: [-4, 1, -2] },
  ],
  fx: {},
  prefabs: [
    { type: "floor_plane", pos: [-5, 0, 0], size: [50, 36], tex: "floorConcrete", repeat: [12, 8], color: "#5a6170" },
    // the front, right to left: the corner pier, the shop window bay, the breached wall, a boarded doorway, the battered wall
    wall("w_pier", [0.2, WALL_H / 2, -4], [1.6, WALL_H, TH]),
    wall("w_sill", [-1.6, 0.45, -4], [2.0, 0.9, TH]),
    wall("w_header", [-1.6, 2.65, -4], [2.0, 0.7, TH]),
    wall("w_front", [-6.35, WALL_H / 2, -4], [7.5, WALL_H, TH]),
    wall("w_door_lintel", [-10.7, 2.6, -4], [1.2, 0.8, TH]),
    wall("w_front2", [-13.25, WALL_H / 2, -4], [3.9, WALL_H, TH]),
    // the side wall with its door
    wall("w_side_a", [1, WALL_H / 2, -2.7875], [TH, WALL_H, 2.175]),
    wall("w_side_b", [1, WALL_H / 2, 0.85], [TH, WALL_H, 2.3]),
    wall("w_lintel", [1, 2.68, -1.0], [TH, 0.64, 1.4]),
    // the canopy's four posts (no collider: nobody walks there)
    ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz], i) => wall(`canopy_post${i}`, [CANOPY.x + sx * (CANOPY.w / 2 - 0.04), CANOPY.y / 2, CANOPY.z + sz * (CANOPY.d / 2 - 0.04)], [0.08, CANOPY.y, 0.08], { tex: null, color: "#2b3034", collider: null })),
    // the window wall in the yard: ONE wall with a 1.4 x 1.4 opening over a 0.9 m sill (wall_box `openings`: no seams)
    wall("win_wall", [WIN.x, WALL_H / 2, WIN.z], [3.4, WALL_H, TH], { collider: null, openings: [{ x: 0, y: 0.9, w: 1.4, h: 1.4 }] }),
    { type: "hinged_door", id: "side_door", pivot: [1, 0, -1.575], width: 1.15, height: 2.24, thickness: 0.07, alignX: 1, baseAngle: -R, tex: "woodDoor", glass: true },
  ],
};

const speedOf = (clipName, id) => {
  const c = getClip(clipName);
  const D = dimsForRig(cast.rig, cast.actors[id]);
  return (c.stride / c.dur) * D.k * D.scale;
};
const walkIn = (id, from, to, t0) => {
  const v = speedOf("z_shamble", id) * 0.85, d = Math.hypot(to[0] - from[0], to[1] - from[1]);
  return { motion: { start: { pos: from, yaw: Math.atan2(to[0] - from[0], to[1] - from[1]) }, segs: [
    { t0: 0, clip: "z_idle" },
    { t0, clip: "z_shamble", to, arrive: t0 + d / v, fade: 0.4 },
  ] } };
};
// you: jog to the window wall, vault through the glass (hands on the sill, the glass goes 0.3 s before the root crosses)
// (the last leg runs straight at the opening: a vault started on a slant swings the body into a pier)
const VZ0 = 0.75, youFrom = [-1.0, 2.0], youMid = [WIN.x, WIN.z - VZ0 - 2.2], youTo = [WIN.x, WIN.z - VZ0];
const vJog = speedOf("jog", "you"), tMid = WIN.t0 + Math.hypot(youMid[0] - youFrom[0], youMid[1] - youFrom[1]) / vJog;
const tVault = tMid + 2.2 / vJog;
console.log(`[H3 BREAK TEST] you: vault at ${tVault.toFixed(2)} s`);
const actors = {
  you: { motion: { start: { pos: youFrom, yaw: Math.PI * 0.9 }, segs: [
    { t0: 0, clip: "idle_alert" },
    { t0: WIN.t0, clip: "jog", to: youMid, arrive: tMid, through: true, fade: 0.3 },
    { t0: tMid, clip: "jog", to: youTo, arrive: tVault, through: true, fade: 0.25 },
    { t0: tVault, clip: "vault", at: [WIN.x, WIN.z], top: 0.9, fade: 0.24 },
    { t0: tVault + 1.1, pace: "walk", to: [WIN.x, WIN.z + 3.6], fade: 0.5 },
  ] } },
  // out through the blown door, straight through the frame
  z1: walkIn("z1", [2.0, -1.0], [-2.4, -0.9], DOOR.t + 0.5),
  // through the breach (behind the wall -> the yard), both inside the hole
  z2: walkIn("z2", [WALL.x - 0.3, -6.4], [WALL.x - 0.9, 1.4], WALL.t + 0.7),
  z3: walkIn("z3", [WALL.x + 0.1, -7.6], [WALL.x + 1.0, 0.8], WALL.t + 1.6),
  // out of the boarded doorway once the last board is gone
  z4: walkIn("z4", [BOARDS.x, -4.8], [BOARDS.x + 0.3, 0.2], BOARDS.hits[2] + 0.2),
  // through the glass panel in the yard (the glass breaks when its body gets there)
  z5: walkIn("z5", [PANEL.at[0] + 0.1, 6.6], [PANEL.at[0] - 0.2, -1.6], 9.0),
};

const cam = (t0, t1, pos0, look0, pos1 = pos0, look1 = look0, fov = 42) => ({ t0, t1, fov, pos0, pos1, look0, look1, ease: "smoothstep" });
const scene = {
  title: "H3 breakables demo",
  duration: DURATION,
  capsuleRadius: 0.2,
  audio: {},
  fxWind: [0.3, 0.05],
  camera: {
    fov: 42,
    shots: [
      cam(0, 3.4, [0.4, 1.6, 2.2], [-1.6, 1.3, -4], [0.2, 1.6, 2.0], [-1.6, 1.3, -4], 44),
      cam(3.4, 6.6, [-3.8, 1.7, 2.2], [0.9, 1.1, -1.0], [-3.6, 1.7, 2.0], [0.9, 1.1, -0.9], 44),
      cam(6.6, 12, [-2.4, 2.3, 5.4], [-5.8, 1.0, -3.6], [-2.8, 2.2, 5.0], [-5.8, 1.0, -3.4], 46),
      cam(12, 21, [-7.2, 2.4, 8.6], [-11.6, 1.1, -2.2], [-7.6, 2.3, 8.2], [-11.2, 1.0, -1.4], 50),
      cam(21, DURATION, [5.0, 1.8, 1.6], [1.8, 1.15, 5.6], [4.7, 1.75, 2.0], [1.8, 1.15, 6.0], 46),
    ],
  },
  actors,
  contacts: [],
  shots: [],
  fx: [
    // the shop window: a hit cracks it, then it bursts out into the yard
    { kind: "glass", at: [-1.6, 1.6, -4], w: 2.0, h: 1.4, yaw: 0, t: GLASS.t, crackAt: GLASS.crackAt, hit: [0.12, -0.05], from: [-1.6, -7], power: 1.1 },
    // the breaching charge on the door (inside), then the door
    { kind: "explosion", at: [1.6, 1.1, -1.0], t: DOOR.t, size: 0.4, debris: 0, linger: 3, burn: false, zones: false, scorch: false, flash: 0.5, shake: 0.5, light: [-0.8, 1.4, -1.0], lightPower: 0.35 },
    { kind: "door_blast", prefab: "side_door", t: DOOR.t + 0.02, from: [3, -1.0], power: 1 },
    // the wall: a charge behind it, a breach from the floor up
    { kind: "explosion", at: [WALL.x, 0.6, -4.9], t: WALL.t, size: 0.6, debris: 0, linger: 4, burn: false, zones: false, scorch: false, flash: 0.6, shake: 0.8, light: [WALL.x, 1.0, -3.3] },
    { kind: "wall_break", prefab: "w_front", t: WALL.t + 0.02, at: [WALL.x, -4], w: 2.0, h: 2.1, floor: true, from: [WALL.x, -7], material: "brick", power: 1.1, color: BRICK_RGB },
    // battered from inside: the hole grows hit by hit
    { kind: "wall_break", prefab: "w_front2", hits: BATTER.hits, at: [BATTER.x, 1.25, -4], w: 1.3, h: 1.2, from: [BATTER.x, -7], material: "brick", color: BRICK_RGB },
    // boards over the doorway, snapped from inside one by one
    { kind: "boards", at: [BOARDS.x, -4], w: 1.2, h: 2.2, yaw: 0, n: 3, hits: BOARDS.hits, from: [BOARDS.x, -7] },
    // a free-standing glass panel in the yard: z5 walks through it
    { kind: "glass", at: PANEL.at, w: 1.4, h: 1.5, sill: 0.3, yaw: 0, by: "z5", power: 0.9 },
    // the canopy's skylight: no t — the wall charge's blast (in reach) breaks it, the shards pop up and drop
    { kind: "glass", at: [CANOPY.x, CANOPY.y, CANOPY.z], w: CANOPY.w, h: CANOPY.d, yaw: 0, skylight: true },
    // the window wall: you vaults through the glass
    { kind: "glass", at: [WIN.x, 1.6, WIN.z], w: 1.4, h: 1.4, yaw: 0, by: "you", lead: 0.3, power: 1.0 },
    // a glass sheet leaning in the yard tips over and shatters on the ground
    { kind: "glass", at: SHEET.at, w: 1.0, h: 1.7, yaw: 90, sheet: true, t: SHEET.t, from: [SHEET.at[0] - 2, SHEET.at[1]] },
  ],
};

ensureDir(OUT);
const write = (name, data) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(data, null, 1) + "\n", "utf8");
write("world.json", world);
write("cast.json", cast);
write("scene.json", scene);
console.log(`[H3 BREAK TEST] wrote ${OUT} (${DURATION}s, ${Object.keys(cast.actors).length} actors, ${scene.fx.length} fx events)`);
