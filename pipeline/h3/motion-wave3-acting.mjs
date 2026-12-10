// Writes the H3 wave-3 acting test stage `episodes/_h3_wave3_acting/` (world.json, cast.json, scene.json): the moves of
// channel/h3/engine/clips/acting2.js (moves roadmap rows 28–30), one group per camera set-up —
//   0–7 s    fear:        cower · hands_up · hands_to_face · sit_floor_down -> hug_knees
//   7–19 s   tired/hurt:  three DIFFERENT rests side by side (run in -> hands_on_knees + breath_hard; back to a wall ->
//                         lean_wall -> slide_wall -> sit_wall + breath_spent; sit_floor + breath_light) · a walk with a
//                         clutched arm (layer "arms") · a walk holding the side (layer "armR") + breath_hard
//   19–31 s  doors:       door_push -> walk through · door_pull -> walk through · door_shut -> door_hold (hinged_door prefabs
//                         swung by the clips' own `door.swing`)
//   31–45 s  things:      pick_box -> carry (walk + carry_box layer) -> put_box · push_heavy (a cabinet) · pull_heavy (a
//                         crate) · hand_over / take_from (a can changes hands)
// Box / crate paths are BAKED from the actors' hands into `prop_box` prefabs (engine/props-acting.js).
//   node pipeline/h3/motion-wave3-acting.mjs
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, ensureDir } from "../lib/common.mjs";

const ENGINE = path.join(ROOT, "channel", "h3", "engine");
const imp = (f) => import(pathToFileURL(path.join(ENGINE, f)).href);
await imp("clips/index.js");
const { getClip } = await imp("motion.js");
const { compileSceneTracks, evalTrack, worldJoints } = await imp("motion-track.js");
const { dimsForRig } = await imp("motion-ik.js");

const OUT = path.join(ROOT, "episodes", "_h3_wave3_acting");
const DUR = 45;
const S = dimsForRig("d", { height: 1 }).scale; // figure units -> metres for a height-1 actor
const R = Math.PI / 2;

// --- cast: rig D, plain everyday clothes
const C = [
  { hoodie: "#c8472b", cap: "#1d1f25" }, { coat: "#465461", hair: "crop", hairColor: "#3a2a20" }, { shirt: "#5e4341", hair: "swept_crop", hairColor: "#1c1a19" },
  { hoodie: "#526358", cap: "#38413a" }, { coat: "#8c846a", hair: "crop", hairColor: "#6a4a30" }, { shirt: "#5e5266", vest: "#796457", hair: "swept_crop", hairColor: "#2a2019" },
];
const actors = {};
const scene = { title: "H3 wave 3 acting test (fear, tired / hurt, doors and things)", duration: DUR, capsuleRadius: 0.2, audio: {}, camera: { fov: 38, shots: [] }, actors: {}, shots: [] };
const cam = (t0, t1, pos0, look0, pos1 = pos0, look1 = look0) => scene.camera.shots.push({ t0, t1, fov: 38, pos0, pos1, look0, look1, ease: "smoothstep" });
let n = 0;
const add = (motion, extra = {}) => {
  const id = `w${String(++n).padStart(2, "0")}`;
  actors[id] = { height: 1, trousers: "#2b2e35", shoes: "#4e3c2f", expr: "calm", ...C[n % C.length], ...extra };
  scene.actors[id] = { motion };
  return id;
};
/** A point of an actor's frame (figure units, x = its left, z = its front) -> world [x, z]. */
const toW = (pos, yaw, [ax, az]) => [pos[0] + (ax * Math.cos(yaw) + az * Math.sin(yaw)) * S, pos[1] + (-ax * Math.sin(yaw) + az * Math.cos(yaw)) * S];
const prefabs = [];
const later = []; // box paths, baked once the tracks exist

// ===================================================================================================================
// group 1: fear (x -3..3, z 0)
// ===================================================================================================================
add({ start: { pos: [-2.4, 0], yaw: 0 }, segs: [{ t0: 0, clip: "idle_alert" }, { t0: 0.8, clip: "cower", fade: 0.35 }] });
add({ start: { pos: [-0.8, 0], yaw: 0 }, segs: [{ t0: 0, clip: "idle_alert" }, { t0: 1.0, clip: "hands_up", fade: 0.45 }] });
add({ start: { pos: [0.8, 0], yaw: 0 }, segs: [{ t0: 0, clip: "stand_relaxed" }, { t0: 1.2, clip: "hands_to_face", fade: 0.5 }] });
add({ start: { pos: [2.4, 0], yaw: 0 }, segs: [{ t0: 0, clip: "idle_alert" }, { t0: 0.6, clip: "sit_floor_down", fade: 0.25 }, { t0: 2.5, clip: "hug_knees", fade: 0.6 }] });
cam(0, 3.5, [0.3, 1.35, 6.2], [0, 0.8, 0], [-0.3, 1.3, 5.9], [0, 0.8, 0]);
cam(3.5, 7, [4.8, 1.2, 3.6], [0.6, 0.75, 0], [4.4, 1.2, 4.0], [0.4, 0.75, 0]);

// ===================================================================================================================
// group 2: tired / hurt (x 8..16): three different rests + two hurt walks
// ===================================================================================================================
const X2 = 12;
// (a) runs in and bends over, hands on the knees, panting
add({ start: { pos: [X2 - 4.4, 3.6], yaw: Math.PI }, segs: [{ t0: 0, clip: "run" }, { t0: 7, clip: "run", to: [X2 - 4.2, 0.2] }, { t0: 9.0, clip: "hands_on_knees", fade: 0.5 }],
  add: [{ t0: 9.0, t1: 19, clip: "breath_hard", fade: 0.4 }] });
// (b) back to a wall: lean, slide down, sit — the wall face at z = WZ, the actor WALL_Z (lean_wall.wall.z) in front of it
const WZ = -1.0;
const wallOff = -getClip("lean_wall").wall.z * S;
add({ start: { pos: [X2 - 1.0, WZ + wallOff], yaw: 0 }, segs: [{ t0: 0, clip: "idle_alert" }, { t0: 7.6, clip: "lean_wall", fade: 0.6 }, { t0: 11.0, clip: "slide_wall", fade: 0.2 }, { t0: 12.9, clip: "sit_wall", fade: 0.12 }],
  add: [{ t0: 12.6, t1: 19, clip: "breath_spent", fade: 0.6 }] });
prefabs.push({ type: "wall_box", pos: [X2 - 1.0, 1.0, WZ - 0.1], size: [1.6, 2.0, 0.2], tex: "wallHall", repeat: [1, 1] });
// (c) sits down on the floor, breathing calmly
add({ start: { pos: [X2 + 1.0, 0], yaw: -0.3 }, segs: [{ t0: 0, clip: "idle_alert" }, { t0: 8.2, clip: "sit_floor_down", fade: 0.25 }, { t0: 10.1, clip: "sit_floor", fade: 0.15 }],
  add: [{ t0: 10.0, t1: 19, clip: "breath_light", fade: 0.6 }] });
// (d) a hurt arm held, walking (tired gait) across the front
add({ start: { pos: [X2 + 3.6, 1.5], yaw: -R }, segs: [{ t0: 0, clip: "idle_alert" }, { t0: 7.2, clip: "walk_tired_mocap", to: [X2 - 1.5, 1.6], fade: 0.4 }, { t0: 18.2, clip: "idle_alert", fade: 0.5 }],
  layers: [{ mask: "arms", segs: [{ t0: 0, clip: "clutch_arm" }] }] });
// (e) holding the right side, walking, breathing hard
add({ start: { pos: [X2 - 3.4, 2.4], yaw: R }, segs: [{ t0: 0, clip: "idle_alert" }, { t0: 7.4, clip: "walk", to: [X2 + 3.0, 2.4], fade: 0.4 }, { t0: 14.6, clip: "idle_alert", fade: 0.5 }],
  layers: [{ mask: { shR: 1, elR: 1, wristR: 1, lowSpineRot: 0.5, upChestRot: 0.6 }, segs: [{ t0: 0, clip: "clutch_side" }] }], add: [{ t0: 7, t1: 19, clip: "breath_hard", fade: 0.4 }] });
cam(7, 13, [X2, 1.5, 8.0], [X2, 0.8, 0.6], [X2 - 0.4, 1.45, 7.6], [X2 - 0.2, 0.8, 0.6]);
cam(13, 19, [X2 + 4.6, 1.2, 4.6], [X2 - 0.6, 0.6, 0.2], [X2 + 4.2, 1.2, 5.0], [X2 - 0.8, 0.6, 0.2]);

// ===================================================================================================================
// group 3: doors (x 22..30). hinged_door's doorway runs along z (frame at x = pivot x): hinge on the actor's left ->
// the actor faces +x (yaw pi/2); hinge on its right -> it faces -x.
// ===================================================================================================================
const X3 = 26;
/** A door clip played at t0 by an actor at pos / yaw -> the hinged_door prefab + the wall either side of it. */
function doorFor(clipName, pos, yaw, t0) {
  const c = getClip(clipName), d = c.door;
  const hinge = toW(pos, yaw, d.hinge);
  const sg = d.hingeSide === "L" ? -1 : 1;
  // the leaf's direction in the world at swing angle th (actor frame (sg cos th, sin th))
  const angOf = (th) => {
    const [wx, wz] = toW([0, 0], yaw, [sg * Math.cos(th), Math.sin(th)]).map((v) => v / S);
    return Math.atan2(-wz, wx);
  };
  const a0 = angOf(d.swing.from), k = Math.sign(((angOf(d.swing.from + 0.01) - a0 + 3 * Math.PI) % (2 * Math.PI)) - Math.PI);
  const a1 = a0 + k * (d.swing.to - d.swing.from);
  const w = d.width * S;
  prefabs.push({ type: "hinged_door", pivot: [hinge[0], 0, hinge[1]], width: w, height: 2.1, alignX: 1, tex: "steelDoor",
    openAnim: { baseAngle: a0, openAngle: a1, openStart: t0 + d.swing.u0 * c.dur, openDur: (d.swing.u1 - d.swing.u0) * c.dur, closeStart: 1e6, closeDur: 1, restAngle: a1 } });
  // walls on both sides of the frame (the doorway spans z hinge .. hinge + w)
  for (const [z0, z1] of [[hinge[1] - 1.0, hinge[1] - 0.12], [hinge[1] + w + 0.12, hinge[1] + w + 1.0]])
    prefabs.push({ type: "wall_box", pos: [hinge[0], 1.25, (z0 + z1) / 2], size: [0.2, 2.5, z1 - z0], tex: "wallHall", repeat: [1, 1] });
  prefabs.push({ type: "wall_box", pos: [hinge[0], 2.31, hinge[1] + w / 2], size: [0.2, 0.38, w + 0.24], tex: "wallHall", repeat: [1, 1] });
}
// push: the door at x = X3 - 2.6 + 0.42 S, the actor walks in from -x
{
  const pos = [X3 - 3.2, -2.2], t0 = 20.0;
  doorFor("door_push", pos, R, t0);
  const end = toW(pos, R, [0.05, 0.4]), through = toW(pos, R, [0.1, 1.9]);
  add({ start: { pos, yaw: R }, segs: [{ t0: 0, clip: "idle_alert" }, { t0, clip: "door_push", fade: 0.25 }, { t0: t0 + 2.4, clip: "walk", to: through, fade: 0.35 }, { t0: t0 + 4.6, clip: "idle_alert", fade: 0.5 }] });
  void end;
}
// pull: a second door
{
  const pos = [X3 - 3.2, 1.4], t0 = 20.6;
  doorFor("door_pull", pos, R, t0);
  const via = toW(pos, R, [0.12, 0.55]), through = toW(pos, R, [0.12, 1.9]);
  add({ start: { pos, yaw: R }, segs: [{ t0: 0, clip: "idle_alert" }, { t0, clip: "door_pull", fade: 0.25 }, { t0: t0 + 2.6, clip: "walk", to: via, fade: 0.35 }, { t0: t0 + 3.9, clip: "walk", to: through, fade: 0.2 }, { t0: t0 + 5.6, clip: "idle_alert", fade: 0.5 }] });
}
// shut: on the far side of a third door, facing back (-x), the door standing open toward it
{
  const pos = [X3 + 2.6, 4.6], t0 = 22.0;
  doorFor("door_shut", pos, -R, t0);
  add({ start: { pos, yaw: -R }, segs: [{ t0: 0, clip: "idle_alert" }, { t0, clip: "door_shut", fade: 0.25 }, { t0: t0 + 2.8, clip: "door_hold", fade: 0.15 }] });
}
cam(19, 25, [X3 - 6.2, 1.6, 4.2], [X3 - 1.6, 0.9, -0.2], [X3 - 5.8, 1.6, 4.6], [X3 - 1.4, 0.9, 0]);
cam(25, 31, [X3 + 5.2, 1.6, 7.0], [X3 + 1.9, 0.9, 3.7], [X3 + 5.0, 1.6, 7.4], [X3 + 1.9, 0.9, 3.8]);

// ===================================================================================================================
// group 4: things (x 36..46): a box picked up, carried, put down · a cabinet pushed · a crate hauled · a hand-over
// ===================================================================================================================
const X4 = 40;
const box = getClip("pick_box").box;
const BS = box.size.map((v) => v * S);
{
  const pos = [X4 - 3.4, -3.0], yaw = R, t0 = 32.0;
  const floor = toW(pos, yaw, box.floor);
  const dest = toW(pos, yaw, [0, 2.4]); // where it walks to with the box
  const tPut = 37.2;
  const id = add({ start: { pos, yaw }, segs: [{ t0: 0, clip: "idle_alert" }, { t0, clip: "pick_box", fade: 0.25 }, { t0: t0 + 2.0, clip: "carry_stand", fade: 0.15 },
    { t0: t0 + 2.4, clip: "walk", to: dest, fade: 0.35 }, { t0: tPut - 0.6, clip: "carry_stand", fade: 0.45 }, { t0: tPut, clip: "put_box", fade: 0.2 }, { t0: tPut + 1.9, clip: "idle_alert", fade: 0.4 }],
    upper: [{ t0: 0, clip: null }, { t0: t0 + 2.4, clip: "carry_box", fade: 0.2 }, { t0: tPut - 0.6, clip: null, fade: 0.4 }] });
  const pb = { type: "prop_box", pos: [floor[0], 0, floor[1]], size: BS, yaw };
  prefabs.push(pb);
  later.push({ id, pb, t0: t0 + getClip("pick_box").grab * 2.0, t1: tPut + getClip("put_box").release * 1.9, mode: "hands" });
}
{
  // push a cabinet (the pushed thing's near face ~ load.ahead in front of the root)
  const pos = [X4 - 1.8, -1.2], yaw = R, t0 = 32.4;
  const to = [pos[0] + 1.6, pos[1]];
  const id = add({ start: { pos, yaw }, segs: [{ t0: 0, clip: "idle_alert" }, { t0, clip: "push_heavy", to, fade: 0.4 }, { t0: t0 + 6.4, clip: "hands_on_knees", fade: 0.6 }] });
  const sz = [0.8, 1.15, 0.5];
  const pb = { type: "prop_box", pos: [pos[0] + 0.62 * S + sz[2] / 2, 0, pos[1]], size: sz, color: "#6d6f64", seamColor: "#4b4d45", yaw };
  prefabs.push(pb);
  later.push({ id, pb, t0: 0, t1: t0 + 7, avg: [t0 + 0.8, t0 + 6], mode: "ahead", handsAt: 0.7 });
}
{
  // haul a crate backward
  const pos = [X4 + 1.4, 0.6], yaw = -R, t0 = 33.0;
  const to = [pos[0] + 1.5, pos[1]];
  const id = add({ start: { pos, yaw }, segs: [{ t0: 0, clip: "idle_alert" }, { t0, clip: "pull_heavy", to, fade: 0.4 }, { t0: t0 + 6.6, clip: "hands_on_knees", fade: 0.6 }] });
  const sz = [0.55, 0.8, 0.55];
  const pb = { type: "prop_box", pos: [pos[0] - 0.58 * S, 0, pos[1]], size: sz, color: "#7a6a52", seamColor: "#574a38", yaw };
  prefabs.push(pb);
  later.push({ id, pb, t0: 0, t1: t0 + 6.6, avg: [t0 + 0.8, t0 + 6], mode: "ahead", grip: -0.03, handsAt: 0.97 });
}
{
  // a can handed over: both clips start together, the two stand handover.gap apart, facing each other
  const gap = getClip("hand_over").handover.gap * S, z = 2.6, t0 = 33.4;
  add({ start: { pos: [X4 + 3.2, z], yaw: R }, segs: [{ t0: 0, clip: "stand_relaxed", prop: "can:R" }, { t0, clip: "hand_over", fade: 0.25 }, { t0: t0 + 2.2, clip: "stand_relaxed", fade: 0.5 }] });
  add({ start: { pos: [X4 + 3.2 + gap, z], yaw: -R }, segs: [{ t0: 0, clip: "stand_relaxed" }, { t0, clip: "take_from", fade: 0.25 }, { t0: t0 + 2.2, clip: "stand_relaxed", fade: 0.5, prop: "can:R" }] });
}
cam(31, 38, [X4 + 0.8, 1.9, 9.4], [X4 + 0.8, 0.7, -0.6], [X4 + 0.4, 1.85, 9.0], [X4 + 0.6, 0.7, -0.6]);
cam(38, 45, [X4 - 3.2, 1.7, 4.6], [X4 - 0.6, 0.5, -2.4], [X4 - 3.4, 1.7, 4.9], [X4 - 0.6, 0.5, -2.2]);

// ===================================================================================================================
// world + baked prop paths
// ===================================================================================================================
const world = {
  name: "H3 wave 3 acting test",
  background: "#0b1016",
  outline: 0.45,
  textures: {
    floorConcrete: { file: "common/floor_concrete.jpg", repeatX: 6, repeatY: 4 },
    wallHall: { file: "common/wall_corridor.jpg", repeatX: 6, repeatY: 1 },
    steelDoor: { file: "common/steel_door.jpg", repeatX: 1, repeatY: 1 },
  },
  lights: [
    { type: "hemisphere", sky: "#5a6e92", ground: "#191b22", intensity: 1.0 },
    { id: "key", type: "directional", color: "#fff0e0", intensity: 1.5, pos: [26, 8, 10], target: [21, 0.9, 0], castShadow: true, shadowSize: 4096, bounds: [-28, 28, 10, -10], far: 44 },
    { id: "rim", type: "directional", color: "#8fb0ff", intensity: 1.8, pos: [14, 4.2, -7], target: [21, 1.0, 0] },
  ],
  prefabs: [
    { type: "floor_plane", pos: [21, 0, 1], size: [70, 26], tex: "floorConcrete", repeat: [16, 6] },
    { type: "wall_box", pos: [21, 2.4, -4.2], size: [70, 4.8, 0.2], tex: "wallHall", repeat: [12, 1] },
    ...prefabs,
  ],
  fx: {},
};
const cast = { rig: "d", actors };

// bake: a carried box follows the middle of the hands (square to them, level); a pushed / hauled thing stays the
// clip's distance ahead of the root, on the floor
const tracks = compileSceneTracks(scene, Object.entries(actors), (id, cfg) => dimsForRig(cast.rig, cfg));
for (const L of later) {
  const tr = tracks.get(L.id);
  const pathOut = [];
  const h = L.pb.size[1];
  let ahead = null;
  if (L.mode === "ahead") {
    // the mean distance from the root to the hands along the facing, + half the thing's depth
    let sum = 0, side = 0, hy = 0, cnt = 0;
    for (let t = L.avg[0]; t <= L.avg[1]; t += 0.1) {
      const res = evalTrack(tr, t), W = worldJoints(tr, res);
      const fx = Math.sin(res.root.yaw), fz = Math.cos(res.root.yaw);
      const mx = (W.haLP.x + W.haRP.x) / 2 - res.root.x, mz = (W.haLP.z + W.haRP.z) / 2 - res.root.z;
      sum += mx * fx + mz * fz;
      side += mx * fz - mz * fx; // along the actor's left
      hy += (W.haLP.y + W.haRP.y) / 2;
      cnt++;
    }
    // (palms flat on the near face: a hand's thickness off it; a grip on the top edge: a little into it)
    ahead = sum / cnt + (L.grip ?? 0.05) * S + L.pb.size[2] / 2;
    L.side = side / cnt;
    // the thing is as tall as puts the hands at `handsAt` of its height (palms at ~70 %, a grip on the top edge ~97 %)
    if (L.handsAt) L.pb.size = [L.pb.size[0], +((hy / cnt) / L.handsAt).toFixed(3), L.pb.size[2]];
  }
  for (let t = L.t0; t <= L.t1 + 1e-6; t += 1 / 30) {
    const res = evalTrack(tr, t), W = worldJoints(tr, res);
    if (L.mode === "hands") {
      const mx = (W.haLP.x + W.haRP.x) / 2, my = (W.haLP.y + W.haRP.y) / 2, mz = (W.haLP.z + W.haRP.z) / 2;
      const dx = W.haLP.x - W.haRP.x, dz = W.haLP.z - W.haRP.z;
      const yaw = Math.atan2(-dz, dx);
      // (the wrists sit 0.02 below and 0.02 ahead of the box's middle)
      const fx = Math.sin(yaw), fz = Math.cos(yaw);
      pathOut.push([+t.toFixed(4), +(mx - 0.02 * S * fx).toFixed(4), +Math.max(h / 2, my + 0.02 * S).toFixed(4), +(mz - 0.02 * S * fz).toFixed(4), +yaw.toFixed(4)]);
    } else {
      const fx = Math.sin(res.root.yaw), fz = Math.cos(res.root.yaw);
      const hh = L.pb.size[1];
      pathOut.push([+t.toFixed(4), +(res.root.x + fx * ahead + fz * L.side).toFixed(4), +(hh / 2).toFixed(4), +(res.root.z + fz * ahead - fx * L.side).toFixed(4), +res.root.yaw.toFixed(4)]);
    }
  }
  if (L.mode === "hands") {
    // it starts exactly where it stood and ends on the floor
    pathOut[pathOut.length - 1][2] = +(h / 2).toFixed(4);
    const p0 = pathOut[0];
    L.pb.pos = [p0[1], 0, p0[3]];
    L.pb.yaw = p0[4];
    p0[2] = +(h / 2).toFixed(4);
  } else {
    L.pb.pos = [pathOut[0][1], 0, pathOut[0][3]];
  }
  L.pb.path = pathOut;
}

ensureDir(OUT);
const write = (name, data) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(data, null, 1) + "\n", "utf8");
write("world.json", world);
write("cast.json", cast);
write("scene.json", scene);
console.log(`[H3 WAVE3 ACTING] wrote ${OUT} (${DUR}s, ${Object.keys(actors).length} actors, ${later.length} baked prop paths)`);
