// Writes the H3 everyday-acting test stage `episodes/_h3_acting_test/` (world.json, cast.json, scene.json): the moves
// of channel/h3/engine/clips/acting.js (moves roadmap rows 24–27), one group per camera set-up —
//   0–6 s    standing:   stand_relaxed · hands_on_hips · arms_crossed · wait_shift
//   6–13 s   low work:   crouch · kneel · kneel_tend (over someone lying) · pick_floor (a can) · reach_forward · reach_up
//   13–22 s  sit / lie:  stand -> sit_chair_down -> sit_chair -> sit_chair_up · stand -> sit_floor_down -> sit_floor ->
//                        sit_floor_up · sit_slump against a wall · lie_side
//   22–30 s  gestures:   point · beckon · wave · nod + shake_head · hand_to_ear · look_far · hold_phone · phone_to_ear · talk
//   node pipeline/h3/motion-acting.mjs
import fs from "node:fs";
import path from "node:path";
import { ROOT, ensureDir } from "../lib/common.mjs";

const OUT = path.join(ROOT, "episodes", "_h3_acting_test");
const R = Math.PI / 2;
const F = 0; // facing the camera (+z)

// --- cast: rig D, plain everyday clothes
const C = [
  { hoodie: "#c8472b", cap: "#1d1f25" }, { coat: "#465461", hair: "crop", hairColor: "#3a2a20" }, { shirt: "#5e4341", hair: "swept_crop", hairColor: "#1c1a19" },
  { hoodie: "#526358", cap: "#38413a" }, { coat: "#8c846a", hair: "crop", hairColor: "#6a4a30" }, { shirt: "#5e5266", vest: "#796457", hair: "swept_crop", hairColor: "#2a2019" },
];
const actor = (i, extra = {}) => ({ height: 1, trousers: "#2b2e35", shoes: "#4e3c2f", expr: "calm", ...C[i % C.length], ...extra });
const actors = {};
const scene = { title: "H3 everyday acting test", duration: 30, capsuleRadius: 0.2, audio: {}, camera: { fov: 38, shots: [] }, actors: {}, shots: [] };
const cam = (t0, t1, pos0, look0, pos1 = pos0, look1 = look0) => scene.camera.shots.push({ t0, t1, fov: 38, pos0, pos1, look0, look1, ease: "smoothstep" });
let n = 0;
const add = (motion, extra = {}) => {
  const id = `a${String(++n).padStart(2, "0")}`;
  actors[id] = actor(n, extra);
  scene.actors[id] = { motion };
  return id;
};
const hold = (pos, clip, yaw = F, more = {}) => ({ start: { pos, yaw }, segs: [{ t0: 0, clip }], ...more });

// --- group 1: standing (x -3..3, z 0)
const G1 = 0;
add(hold([-2.4, G1], "stand_relaxed"));
add(hold([-0.8, G1], "hands_on_hips"));
add(hold([0.8, G1], "arms_crossed"));
add(hold([2.4, G1], "wait_shift"));
cam(0, 3, [0.4, 1.35, 6.4], [0, 0.95, 0], [-0.4, 1.35, 6.2], [0, 0.95, 0]);
cam(3, 6, [4.6, 1.3, 3.8], [0.6, 0.9, 0], [4.2, 1.3, 4.2], [0.4, 0.9, 0]);

// --- group 2: low work (x 10..17)
const X2 = 10;
add(hold([X2 - 2.6, 0], "crouch"));
add(hold([X2 - 1.0, 0], "kneel", 0.5));
// someone lying, someone kneeling over them (the patient's chest about 0.55 in front of the knees)
add(hold([X2 + 0.75, -0.05], "lie_back", R), { coat: "#6b5a4a" });
add(hold([X2 + 0.38, -0.4], "kneel_tend", 0)); // CPR from the far side, facing the camera: hands stacked on the patient's sternum
// picks a can off the floor (the floor can hides at the grab, u 0.48 of 1.9 s) and keeps it in the hand
add({ start: { pos: [X2 + 2.5, 0], yaw: F }, segs: [{ t0: 0, clip: "idle_alert" }, { t0: 6.5, clip: "pick_floor", fade: 0.2 }, { t0: 8.4, clip: "idle_alert", fade: 0.5, prop: "can:R" }] });
add({ ...hold([X2 + 4.0, 0], "stand_relaxed", -0.4), upper: [{ t0: 0, clip: "reach_forward" }] });
add(hold([X2 + 5.4, 0], "reach_up", 0.3));
cam(6, 9.5, [X2 + 1.4, 1.25, 7.4], [X2 + 1.4, 0.6, 0], [X2 + 1.2, 1.25, 7.0], [X2 + 1.2, 0.6, 0]);
cam(9.5, 13, [X2 - 3.6, 1.0, 3.4], [X2 + 0.2, 0.5, 0], [X2 - 3.2, 1.0, 3.8], [X2 + 0.4, 0.5, 0]);

// --- group 3: sitting / lying (x 20..26), a wall behind at z -1.2
const X3 = 20;
add({ start: { pos: [X3 - 1.8, -0.05], yaw: F }, segs: [{ t0: 0, clip: "idle_alert" }, { t0: 13.6, clip: "sit_chair_down", fade: 0.25 }, { t0: 14.75, clip: "sit_chair", fade: 0.1 }, { t0: 18.6, clip: "sit_chair_up", fade: 0.15 }, { t0: 19.85, clip: "idle_alert", fade: 0.4 }] });
add({ start: { pos: [X3 - 0.2, 0], yaw: F }, segs: [{ t0: 0, clip: "idle_alert" }, { t0: 13.8, clip: "sit_floor_down", fade: 0.25 }, { t0: 15.7, clip: "sit_floor", fade: 0.15 }, { t0: 18.8, clip: "sit_floor_up", fade: 0.15 }, { t0: 20.4, clip: "idle_alert", fade: 0.4 }] });
add(hold([X3 + 1.4, -0.78], "sit_slump", F));
add(hold([X3 + 3.0, 0.1], "lie_side", -R));
cam(13, 17.5, [X3 + 0.4, 1.3, 6.8], [X3 + 0.4, 0.55, 0], [X3 + 0.2, 1.25, 6.4], [X3 + 0.2, 0.55, 0]);
cam(17.5, 22, [X3 + 4.6, 1.1, 3.8], [X3 + 0.4, 0.5, -0.2], [X3 + 4.2, 1.1, 4.2], [X3 + 0.2, 0.5, -0.2]);

// --- group 4: gestures (x 30..38), everyone standing relaxed under the gesture layer
const X4 = 30;
const gest = (x, z, upper, yaw = F, more = {}) => add({ start: { pos: [x, z], yaw }, segs: [{ t0: 0, clip: "stand_relaxed" }], upper, ...more });
gest(X4 - 3.0, 0, [{ t0: 0, clip: "point" }], -1.1); // (points off to screen left: side-on in both cameras)
gest(X4 - 1.5, 0, [{ t0: 0, clip: "beckon" }], -1.0);
gest(X4 + 0.0, 0, [{ t0: 0, clip: "wave" }]);
add({ start: { pos: [X4 + 1.5, 0], yaw: F }, segs: [{ t0: 0, clip: "stand_relaxed" }], layers: [{ mask: "head", segs: [{ t0: 0, clip: null }, { t0: 22.6, clip: "nod", fade: 0.15 }, { t0: 23.9, clip: null, fade: 0.2 }, { t0: 26.4, clip: "shake_head", fade: 0.15 }, { t0: 27.8, clip: null, fade: 0.2 }] }] });
gest(X4 + 3.0, 0, [{ t0: 0, clip: "hand_to_ear" }]);
gest(X4 - 2.2, -1.6, [{ t0: 0, clip: "look_far" }], 0.4);
gest(X4 - 0.7, -1.6, [{ t0: 0, clip: "hold_phone" }]);
gest(X4 + 0.8, -1.6, [{ t0: 0, clip: "phone_to_ear" }]);
gest(X4 + 2.3, -1.6, [{ t0: 0, clip: "talk" }], -0.3);
cam(22, 26, [X4, 1.4, 7.6], [X4, 0.95, -0.6], [X4 - 0.4, 1.4, 7.2], [X4 - 0.2, 0.95, -0.6]);
cam(26, 30, [X4 + 4.2, 1.35, 4.8], [X4 + 0.2, 0.95, -0.8], [X4 + 3.8, 1.35, 5.2], [X4, 0.95, -0.8]);

// --- world
const world = {
  name: "H3 everyday acting test",
  background: "#0b1016",
  outline: 0.45,
  textures: { floorConcrete: { file: "common/floor_concrete.jpg", repeatX: 6, repeatY: 4 }, wallHall: { file: "common/wall_corridor.jpg", repeatX: 6, repeatY: 1 } },
  lights: [
    { type: "hemisphere", sky: "#5a6e92", ground: "#191b22", intensity: 1.0 },
    { id: "key", type: "directional", color: "#fff0e0", intensity: 1.5, pos: [22, 7, 9], target: [17, 0.9, 0], castShadow: true, shadowSize: 4096, bounds: [-24, 24, 8, -8], far: 40 },
    { id: "rim", type: "directional", color: "#8fb0ff", intensity: 1.8, pos: [10, 4.2, -6], target: [17, 1.0, 0] },
  ],
  prefabs: [
    { type: "floor_plane", pos: [17, 0, 0], size: [60, 24], tex: "floorConcrete", repeat: [14, 6] },
    { type: "wall_box", pos: [17, 2.4, -3.2], size: [60, 4.8, 0.2], tex: "wallHall", repeat: [10, 1] },
    // the wall the slumped one leans on
    { type: "wall_box", pos: [X3 + 1.4, 0.6, -1.18], size: [1.4, 1.2, 0.2], tex: "wallHall", repeat: [1, 1] },
    // the chair behind the one who sits down (its back to the camera side is -z)
    { type: "chair", pos: [X3 - 1.8, 0, -0.42], seatH: 0.42 },
    // the can a09 picks up: under its hand at the grab (7.41 s), from then on the can in the hand
    { type: "can", pos: [X2 + 2.504, 0, 0.329], hideAt: 6.5 + 0.48 * 1.9 },
  ],
  fx: {},
};

ensureDir(OUT);
const write = (name, data) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(data, null, 1) + "\n", "utf8");
write("world.json", world);
write("cast.json", { rig: "d", actors });
write("scene.json", scene);
console.log(`[H3 ACTING TEST] wrote ${OUT} (${scene.duration}s, ${Object.keys(actors).length} actors)`);
