// H3 prop lifecycle, timeline joint keying & City Kit two-hand IK visual test -> episodes/_h3_items_test:
//   - t=0..1.5: `hero_carbine` rests horizontally on the low bench beside `you`; `mate` holds `shotgun` 2-handed (`grip_l` + `fore_end` pump); `guard` holds `food_can` 1-handed (`L`).
//   - t=1.5..5.0: `you` picks up `hero_carbine` (`blend: 0.35`), two-hand IK snaps `L` onto `grip_l`, charges handle (`charging`), aims and fires at 3.5s (City Kit `muzzle` anchor + `trigger` joint).
//   - t=5.2..7.0: `you` hands `hero_carbine` over to `guard` (`hand: "R"`, `blend: 0.45`, yielding to `guard`'s `L` `food_can` automatically!).
//   - t=7.0..8.6: `guard` slings `hero_carbine` onto `"back"` (`mode: "stow"`) and turns 3/4 back so the slung rifle is visible.
//   - t=8.6..10.0: `guard` sets `hero_carbine` down on the floor in front (`mode: "world"`).
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "../..");
const epDir = path.join(ROOT, "episodes", "_h3_items_test");
fs.mkdirSync(path.join(epDir, "audio"), { recursive: true });

const world = {
  name: "items_twohand_lifecycle_test",
  background: "#1c2228",
  wallCap: "#161a1e",
  hero: { actor: "you" },
  lights: [
    { type: "hemisphere", sky: "#c2d4dc", ground: "#3b434a", intensity: 0.9 },
    {
      id: "keyDir", type: "directional", color: "#fff4e4", intensity: 1.05,
      pos: [-3.5, 9, 6.5], target: [0, 0.8, 0], castShadow: true, shadowSize: 2048, bounds: [-8, 8, 6, -6], far: 30,
    },
  ],
  prefabs: [
    { id: "floor", type: "floor_plane", pos: [0, 0, 0], size: [18, 14], color: "#2d353c" },
    { id: "bench", type: "holding_bench", pos: [0.35, 0, -0.35], width: 1.3, depth: 0.46, collider: "solid" },
  ],
};

const cast = {
  rig: "d",
  actors: {
    you: { shirt: "#355570", trousers: "#242c35", hair: "short_clean", hairColor: "#25201c", expr: "focused" },
    mate: {
      jacket: "#4c5842", trousers: "#292c30", cap: "#2b3238", expr: "grim",
      items: [
        {
          id: "shotgun",
          hand: "R",
          aim: true,
          aimPitch: 0,
          twoHand: true,
          joints: {
            fore_end: [[0.4, 0], [1.2, -0.09, "out"], [1.7, 0, "smooth"]],
            trigger: [[3.35, 0], [3.42, 22, "out"], [3.58, 0, "smooth"]],
          },
        },
      ],
    },
    guard: {
      shirt: "#6b5446", trousers: "#2b2f35", expr: "calm",
      items: [
        { id: "food_can", hand: "L", twoHand: false },
      ],
    },
  },
};

const rifleReadyPose = {
  shR: [0.15, 0.12, -0.25],
  elR: -1.85,
};

const scene = {
  title: "items_twohand_lifecycle_test",
  duration: 10.0,
  audio: {},
  overlays: {},
  camera: {
    fov: 44,
    shots: [
      { t0: 0, t1: 10.0, pos0: [-1.1, 1.55, 3.2], pos1: [-0.6, 1.5, 3.1], look0: [0.05, 1.05, 0.1], look1: [0.25, 1.0, 0.15] },
    ],
  },
  actors: {
    you: {
      tracks: [
        { t0: 0, t1: 1.4, action: "pose", pose: "ready_down", yaw: 0.15, path: [[0, -0.15, 0.25], [1.4, -0.15, 0.25]] },
        { t0: 1.4, t1: 5.1, action: "pose", pose: rifleReadyPose, yaw: 0.25, pos: [-0.15, 0.25] },
        { t0: 5.1, t1: 10.0, action: "pose", pose: "idle_alert", yaw: 0.6, pos: [-0.15, 0.25] },
      ],
    },
    mate: {
      tracks: [
        { t0: 0, t1: 10.0, action: "pose", pose: rifleReadyPose, yaw: 0.2, pos: [-1.45, 0.1] },
      ],
    },
    guard: {
      tracks: [
        { t0: 0, t1: 5.0, action: "pose", pose: "idle_alert", yaw: -0.55, pos: [1.05, 0.25] },
        { t0: 5.0, t1: 6.9, action: "pose", pose: rifleReadyPose, yaw: -0.45, pos: [1.05, 0.25] },
        { t0: 6.9, t1: 8.6, action: "pose", pose: "idle_alert", yaw: 2.35, pos: [1.05, 0.25] },
        { t0: 8.6, t1: 10.0, action: "pose", pose: "idle_alert", yaw: -0.35, pos: [1.05, 0.25] },
      ],
    },
  },
  items: [
    {
      name: "hero_carbine",
      id: "carbine",
      params: { seed: 7 },
      joints: {
        charging: [[1.9, 0], [2.1, -0.075, "out"], [2.35, 0, "smooth"]],
        trigger: [[3.35, 0], [3.42, 20, "out"], [3.6, 0, "smooth"]],
      },
      light: { color: "#fff0cc", intensity: 12, distance: 12, on: [[2.4, 5.2]] },
      attach: [
        { t: 0.0, mode: "world", pos: [0.35, 0.48, -0.35], rot: [0, 1.57, 1.57] },
        { t: 1.5, mode: "hand", actor: "you", hand: "R", aim: true, aimPitch: 2, twoHand: true, blend: 0.35 },
        { t: 5.2, mode: "hand", actor: "guard", hand: "R", aim: true, aimPitch: 4, twoHand: true, blend: 0.45 },
        { t: 7.0, mode: "stow", actor: "guard", mount: "back", blend: 0.35 },
        { t: 8.6, mode: "world", pos: [0.65, 0.04, 0.6], rot: [0, 0.4, 1.57], blend: 0.35 },
      ],
    },
  ],
  shots: [
    { t: 3.45, actor: "you", item: "hero_carbine", target: [0.5, 1.2, 4.0] },
    { t: 3.45, actor: "mate", target: [-1.0, 1.2, 4.0] },
  ],
};

fs.writeFileSync(path.join(epDir, "world.json"), JSON.stringify(world, null, 2));
fs.writeFileSync(path.join(epDir, "cast.json"), JSON.stringify(cast, null, 2));
fs.writeFileSync(path.join(epDir, "scene.json"), JSON.stringify(scene, null, 2));
console.log("[motion-items] wrote", epDir);
