// Writes the H3 FX cluster-4 demo stage `episodes/_h3_collapse_test/` (docs/h3-fx-roadmap.md F6, 2026-12-10):
//   1) a market canopy creaks, sags and folds into a V onto the dead under it (the middle ones are crushed);
//   2) a building face peels off a row at a time onto the dead walking past;
//   3) a row of shelves goes over like dominoes; a beam swings down off its post onto one of the dead;
//   4) a two-storey frame is cut at the foot: the floors pancake, the columns buckle out, a dust wave;
//   5) a bridge span is blown in the middle and folds down into the dry canal onto the dead under it.
//   node pipeline/h3/motion-collapse.mjs   then: node pipeline/h3/build.mjs episodes/_h3_collapse_test --skip-check
import fs from "node:fs";
import path from "node:path";
import { ROOT, ensureDir } from "../lib/common.mjs";

const OUT = path.join(ROOT, "episodes", "_h3_collapse_test");
const R = Math.PI / 2;
const DURATION = 37;
const T_ROOF = 5.0, T_FACADE = 11.0, T_STACK = 16.8, T_BEAM = 18.6, T_FRAME = 24.0, T_SPAN = 31.5;
const ROOF = [0, 0], FACADE = [25, -4], STACK = [42, -2], FRAME = [65, 0], SPAN = [90, 0];

// the dead: where each one starts, where it goes (null = stays), what it faces
const Z = {
  // under the canopy: three in the middle (crushed), two near the eaves (spared), one outside
  a1: { at: [-2.4, 0.3], face: [0, 5] }, a2: { at: [0.4, -0.5], to: [0.8, 0.2], face: [-3, 8] }, a3: { at: [3.0, 0.6], face: [-3, 8] },
  a4: { at: [-3.4, 3.5], face: [-3, 8] }, a5: { at: [2.2, -3.5], face: [-3, 8] }, a6: { at: [6.0, 3.6], to: [4.4, 6.0], face: [-3, 8] },
  // walking past the building face
  b1: { at: [19.0, -1.4], to: [31.0, -1.4] }, b2: { at: [30.5, -0.6], to: [20.0, -0.6] }, b3: { at: [21.5, 0.9], to: [28.5, 0.9] },
  // by the shelves / under the beam
  c1: { at: [54.6, -4.4], face: [44, -2] }, c2: { at: [55.5, 0.9], face: [50, 3] },
  // in and round the frame
  d1: { at: [63.6, 0.8], face: [66, 6] }, d2: { at: [66.4, -1.0], face: [66, 6] }, d3: { at: [69.5, 4.8], face: [65, 0] }, d4: { at: [60.0, -4.6], face: [65, 0] },
  // in the canal under the span (shin-deep water)
  e1: { at: [88.6, 0.4], to: [90.4, 1.2] }, e2: { at: [91.2, -1.6], face: [88, 8] }, e3: { at: [93.2, 1.4], face: [88, 8] },
  e4: { at: [85.2, 6.2], face: [92, 12] }, e5: { at: [95.6, 5.6], face: [88, 12] },
};
const ids = Object.keys(Z);
const cast = {
  rig: "d",
  actors: {
    you: { height: 1, hoodie: "#3e6a8c", trousers: "#1c1e23", shoes: "#5d4737", cap: "#1d1f25", expr: "focused" },
    ...Object.fromEntries(ids.map((id, i) => [id, {
      zombie: true, height: 0.96 + (i % 4) * 0.02, expr: "dead_snarl", trousers: ["#2d3548", "#2f3238", "#3a3530"][i % 3], shoes: "#4e3c2f",
      ...[{ shirt: "#8f8676" }, { coat: "#4d5257", hair: "messy_zombie", hairColor: "#282c26" }, { shirt: "#725056" }, { shirt: "#5f6b52" }, { shirt: "#6d6a80" }][i % 5],
    }])),
  },
};

const wall = (pos, size, extra = {}) => ({ type: "wall_box", pos, size, tex: "wallHall", repeat: [Math.max(1, Math.round(Math.max(size[0], size[2]) / 3)), Math.max(1, Math.round(size[1] / 3))], cast: true, ...extra });
const world = {
  name: "H3 FX cluster-4 demo (roof fold, facade, dominoes, beam, frame pancake, bridge span)",
  background: "#6f7c98",
  fog: { color: "#8a91a3", density: 0.012 },
  look: { mode: "cine", tone: "aces", exposure: 1.05, env: 0.2, ao: { radius: 0.35, intensity: 1 }, bloom: { strength: 0.4, radius: 0.6, threshold: 1.0 }, dof: null, vignette: 0.3 },
  textures: { floorConcrete: { file: "common/floor_concrete.jpg", repeatX: 1, repeatY: 1 }, wallHall: { file: "common/wall_corridor.jpg", repeatX: 1, repeatY: 1 } },
  lights: [
    { type: "hemisphere", sky: "#a9b4cc", ground: "#4a443e", intensity: 0.95 },
    { id: "sun", type: "directional", color: "#ffd2a8", intensity: 1.5, pos: [60, 14, 22], target: [45, 0.5, 0], castShadow: true, shadowSize: 4096, shadowRadius: 3, bounds: [-70, 70, 30, -30], far: 120 },
    { id: "rimCool", type: "directional", color: "#8aa4d8", intensity: 0.6, pos: [30, 8, -20], target: [45, 1, 0] },
  ],
  fx: {},
  prefabs: [
    { type: "floor_plane", pos: [45, 0, 0], size: [240, 110], tex: "floorConcrete", repeat: [54, 25], color: "#646770" },
    // the building behind the face that peels (its side and back walls; the face itself is the fx)
    wall([FACADE[0], 3.75, FACADE[1] - 6], [9.4, 7.5, 0.3]),
    wall([FACADE[0] - 4.65, 3.75, FACADE[1] - 3], [0.3, 7.5, 6]),
    wall([FACADE[0] + 4.65, 3.75, FACADE[1] - 3], [0.3, 7.5, 6]),
    // the post the beam hangs from (its other end lost its post)
    { type: "wall_box", pos: [55.5, 1.6, 3.9], size: [0.3, 3.2, 0.3], tex: "wallHall", repeat: [1, 1], color: "#8e8a83" },
    // the canal banks either side of the span (the piers and abutments stand in them)
    { type: "wall_box", pos: [SPAN[0] - 11.8, 0.6, 0], size: [10, 1.2, 64], tex: "floorConcrete", repeat: [5, 15], color: "#7d7f86" },
    { type: "wall_box", pos: [SPAN[0] + 11.8, 0.6, 0], size: [10, 1.2, 64], tex: "floorConcrete", repeat: [5, 15], color: "#7d7f86" },
    // the far side of the canal and a back wall for the bridge shot
    wall([SPAN[0], 3.5, -14], [70, 7, 0.3], { cast: false }),
    wall([0, 4, -16], [40, 8, 0.3], { cast: false }),
  ],
};

const actors = {};
ids.forEach((id) => {
  const z = Z[id], segs = [{ t0: 0, clip: "z_idle", ...(z.face ? { face: z.face } : {}) }];
  if (z.to) {
    const d = Math.hypot(z.to[0] - z.at[0], z.to[1] - z.at[1]), t0 = 0.4, arrive = t0 + d / 0.42;
    segs.push({ t0, clip: "z_shamble", to: z.to, arrive, fade: 0.4 });
    if (arrive < DURATION) segs.push({ t0: arrive, clip: "z_idle", ...(z.face ? { face: z.face } : {}), fade: 0.5 });
  }
  const yaw = z.to ? Math.atan2(z.to[0] - z.at[0], z.to[1] - z.at[1]) : z.face ? Math.atan2(z.face[0] - z.at[0], z.face[1] - z.at[1]) : 0;
  actors[id] = { motion: { start: { pos: z.at, yaw }, segs } };
});
actors.you = { motion: { start: { pos: [-3.2, 8.6], yaw: Math.PI * 0.9 }, segs: [
  { t0: 0, clip: "idle_alert" },
  { t0: T_ROOF + 0.9, clip: "startle_back", fade: 0.1 },
  { t0: T_ROOF + 2.2, clip: "idle_alert", face: [0, 0], fade: 0.5 },
] } };

const cam = (t0, t1, pos0, look0, pos1 = pos0, look1 = look0, fov = 44) => ({ t0, t1, fov, pos0, pos1, look0, look1, ease: "smoothstep" });
const scene = {
  title: "H3 FX cluster-4 demo",
  duration: DURATION,
  capsuleRadius: 0.2,
  audio: {},
  fxWind: [0.35, 0.05],
  camera: {
    fov: 44,
    shots: [
      cam(0, 9.5, [12.5, 2.6, 9.5], [-0.6, 1.4, 1.0], [11.8, 2.4, 8.9], [-0.6, 1.2, 1.0], 50),
      cam(9.5, 15.6, [25.5, 2.4, 14.5], [25.0, 3.1, -4.0], [25.2, 2.4, 13.8], [25.0, 2.9, -4.0], 52),
      cam(15.6, 21.8, [40.8, 4.3, 9.8], [48.6, 0.8, -1.0], [41.8, 4.0, 9.2], [49.6, 0.8, -0.4], 54),
      cam(21.8, 29.0, [70.5, 3.6, 17.5], [65.0, 2.8, 0.0], [70.0, 3.4, 16.8], [65.0, 2.4, 0.0], 50),
      cam(29.0, DURATION, [93.5, 2.6, 21.0], [90.0, 3.0, 0.0], [93.0, 2.8, 20.2], [90.0, 2.6, 0.0], 56),
    ],
  },
  actors,
  contacts: [],
  shots: [],
  fx: [
    { kind: "roof_fold", at: ROOF, w: 9, d: 8, h: 3.0, t: T_ROOF, mode: "v", sag: 1.6, cols: 4, color: "#a39d94", colColor: "#7d7a74" },
    { kind: "facade_fold", at: FACADE, w: 9, h: 7.5, thick: 0.32, rows: 3, cols: 4, t: T_FACADE, stagger: 0.5, thick: 0.44, color: "#b7a993" },
    { kind: "stack_fall", at: STACK, n: 6, gap: 0.85, size: [0.9, 1.7, 2.0], t: T_STACK, color: "#b9bec4" },
    { kind: "beam_fall", at: [55.5, 3.2, 1.6], len: 4.6, size: 0.3, yaw: 90, pivot: "a", t: T_BEAM, color: "#6b5a48" },
    { kind: "collapse", at: FRAME, mode: "pancake", w: 7, d: 6, floors: 2, fh: 3.2, t: T_FRAME, charge: true, color: "#a7a197", colColor: "#86827b" },
    { kind: "collapse", at: SPAN, mode: "span", len: 14, w: 6, h: 5, deck: 0.7, approach: 9, t: T_SPAN, charge: true, water: { y: 0.3, w: 13.6, d: 64 }, color: "#9d988f", colColor: "#827e77" },
  ],
};

ensureDir(OUT);
const write = (name, data) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(data, null, 1) + "\n", "utf8");
write("world.json", world);
write("cast.json", cast);
write("scene.json", scene);
console.log(`[H3 COLLAPSE TEST] wrote ${OUT} (${DURATION}s, ${Object.keys(cast.actors).length} actors, ${scene.fx.length} fx events)`);
