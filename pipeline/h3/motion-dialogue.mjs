// Writes the H3 dialogue test stage `episodes/_h3_dialogue_test/` (world.json, cast.json, scene.json, audio/narration.wav) on
// the CURRENT figures — rig D + the motion core — for the dialogue pass (engine/speech.js, docs/h3-architecture.md
// "Dialogue"). The voice is the real E046 cut 71.6–80.0 s of the custody slice: the sergeant shouts twice to "you",
// "you" answers. The two face each other at an angle to the camera, so the turn to the listener shows; a third stands
// behind and only listens.
//   0–3.9 s    two-shot from the front           (sergeant: "They're in custody!")
//   3.9–6.2 s  the sergeant, from the listener's side (sergeant: "Those men are in my custody!")
//   6.2–8.4 s  "you", from the sergeant's side   (you: "Not since the van,")
//   node pipeline/h3/motion-dialogue.mjs   then   node pipeline/h3/speech.mjs episodes/_h3_dialogue_test
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { ROOT, ensureDir } from "../lib/common.mjs";

const OUT = path.join(ROOT, "episodes", "_h3_dialogue_test");
const SRC = path.join(ROOT, "episodes", "H3-SLICE-E046_sc1", "audio", "narration.wav");
const CUT0 = 71.6, DUR = 8.4;
const P = [-1.1, 0], Y = [1.1, 0.2], K = [0.1, -1.5];

const actors = {
  pruitt: { height: 1, shirt: "#d9d4c6", trousers: "#23262c", shoes: "#3a2f27", hair: "crop", hairColor: "#9b9a94", expr: "grim" },
  you: { height: 1, shirt: "#2c3a4c", trousers: "#1f232a", shoes: "#2a2622", hair: "crop", hairColor: "#2a211c", expr: "grim" },
  constable: { height: 0.98, shirt: "#324c64", trousers: "#1f232a", shoes: "#2a2622", hair: "swept_crop", hairColor: "#231e1b", expr: "panic" },
};
// lines (scene seconds = E046 time − 71.6)
const L1 = [0.65, 1.92], L2 = [4.03, 6.05], L3 = [6.33, 7.61];
const talk = (ws) => ws.flatMap(([a, b]) => [{ t0: a - 0.05, clip: "talk", fade: 0.25 }, { t0: b + 0.1, clip: null, fade: 0.45 }]);
const scene = {
  title: "H3 dialogue test (mouths from the voice, turn to the listener)",
  duration: DUR, capsuleRadius: 0.2, audio: { narration: "narration.wav" },
  camera: { fov: 38, shots: [
    { t0: 0, t1: 3.9, fov: 38, pos0: [0, 1.55, 5.2], pos1: [0, 1.52, 4.9], look0: [0, 1.2, -0.2], look1: [0, 1.2, -0.2], ease: "smoothstep" },
    // over the listener's shoulder: the listener's back in the foreground, the speaker's face beyond
    { t0: 3.9, t1: 6.2, fov: 36, pos0: [2.45, 1.62, 0.95], pos1: [2.4, 1.62, 0.9], look0: [-1.1, 1.3, 0], look1: [-1.1, 1.3, 0], ease: "smoothstep" },
    { t0: 6.2, t1: DUR, fov: 36, pos0: [-2.45, 1.62, 0.75], pos1: [-2.4, 1.62, 0.7], look0: [1.1, 1.3, 0.2], look1: [1.1, 1.3, 0.2], ease: "smoothstep" },
  ] },
  actors: {
    pruitt: { motion: { start: { pos: P, yaw: 0.55 }, segs: [{ t0: 0, clip: "idle_alert" }], upper: talk([L1, L2]) },
      exprTracks: [{ t0: 0, t1: L1[0] - 0.1, kind: "blink_or", expr: "grim", blinkSeed: 1 }, { t0: L1[0] - 0.1, t1: L2[1] + 0.2, expr: "shout" }, { t0: L2[1] + 0.2, t1: DUR, kind: "blink_or", expr: "grim", blinkSeed: 1 }] },
    you: { motion: { start: { pos: Y, yaw: -0.55 }, segs: [{ t0: 0, clip: "idle_alert" }], upper: talk([L3]) },
      exprTracks: [{ t0: 0, t1: DUR, kind: "blink_or", expr: "grim", blinkSeed: 7 }] },
    constable: { motion: { start: { pos: K, yaw: 0.1 }, segs: [{ t0: 0, clip: "idle_alert" }] },
      exprTracks: [{ t0: 0, t1: DUR, kind: "blink_or", expr: "focused", blinkSeed: 5 }] },
  },
  speech: [
    { actor: "pruitt", t0: L1[0], t1: L1[1], to: "you" },
    { actor: "pruitt", t0: L2[0], t1: L2[1], to: "you" },
    { actor: "you", t0: L3[0], t1: L3[1], to: "pruitt" },
  ],
  shots: [],
};
const world = {
  name: "H3 dialogue test", background: "#0b1016", outline: 0.45,
  textures: { floorConcrete: { file: "common/floor_concrete.jpg", repeatX: 6, repeatY: 4 }, wallHall: { file: "common/wall_corridor.jpg", repeatX: 6, repeatY: 1 } },
  lights: [
    { type: "hemisphere", sky: "#5a6e92", ground: "#191b22", intensity: 1 },
    { id: "key", type: "directional", color: "#fff0e0", intensity: 1.5, pos: [0.5, 7, 9], target: [0, 0.9, 0], castShadow: true, shadowSize: 2048, bounds: [-8, 8, 8, -8], far: 30 },
    { id: "fill", type: "directional", color: "#e8eefc", intensity: 0.6, pos: [-6, 3, 4], target: [0, 1.2, 0] },
    { id: "fill2", type: "directional", color: "#e8eefc", intensity: 0.6, pos: [6, 3, 4], target: [0, 1.2, 0] },
    { id: "rim", type: "directional", color: "#8fb0ff", intensity: 1.6, pos: [-5, 4, -6], target: [0, 1, 0] },
  ],
  prefabs: [
    { type: "floor_plane", pos: [0, 0, 0], size: [16, 12], tex: "floorConcrete", repeat: [4, 3] },
    { type: "wall_box", pos: [0, 2.2, -3.2], size: [16, 4.4, 0.2], tex: "wallHall", repeat: [3, 1] },
    { type: "wall_box", pos: [-6, 2.2, 1.8], size: [0.2, 4.4, 10], tex: "wallHall", repeat: [2, 1] },
    { type: "wall_box", pos: [6, 2.2, 1.8], size: [0.2, 4.4, 10], tex: "wallHall", repeat: [2, 1] },
  ],
  fx: {},
};
const cast = { rig: "d", actors };

ensureDir(path.join(OUT, "audio"));
const r = spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-ss", String(CUT0), "-t", String(DUR), "-i", SRC, "-ac", "1", "-ar", "48000", "-c:a", "pcm_s16le", path.join(OUT, "audio", "narration.wav")], { stdio: "inherit" });
if (r.status !== 0) throw new Error("ffmpeg cut failed");
const write = (name, data) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(data, null, 1) + "\n", "utf8");
write("world.json", world);
write("cast.json", cast);
write("scene.json", scene);
console.log(`[H3 DIALOGUE TEST] wrote ${OUT} (${DUR}s, ${Object.keys(actors).length} actors, ${scene.speech.length} lines)`);
