// A generated, dialogue-free fixture. All reaction segments come from the S3 pass.
import { compileSurvival } from "./compile/survival.mjs";

const cast = { actors: {} };
const actors = {}, people = [];
function zombie(id, x, start, end, shirt) {
  people.push({ id, zombie: true });
  cast.actors[id] = { zombie: true, rig: "d", height: 1, hair: "messy_zombie", hairColor: "#282521",
    shirt, trousers: "#303945", shoes: "#2a2c2d", expr: "dead_snarl" };
  actors[id] = { showAt: start, hideAt: end, exprTracks: [{ t0: 0, t1: 18, expr: "dead_snarl" }],
    motion: { start: { pos: [x, 0], yaw: 0 }, segs: [{ t0: 0, clip: "z_idle" }] } };
}
zombie("alex", 0, 0, 7.6, "#995936");
zombie("dana", 5, 7.6, 13.6, "#44637a");
zombie("joel", 10, 13.6, 18, "#85535c");
const cues = [
  [0, 0.85, "Alex is handcuffed."],
  [0.85, 2.8, "Alex struggles."],
  [2.8, 4.5, "Alex claws at the air."],
  [4.5, 6.05, "Alex lunges and tries to bite."],
  [6.05, 7.6, "Alex shambles forward."],
  [7.6, 8.45, "Dana is tied with rope behind her back."],
  [8.45, 10.4, "Dana thrashes."],
  [10.4, 11.95, "Dana snaps at the air."],
  [11.95, 13.6, "Dana walks forward."],
  [13.6, 14.35, "Joel is cuffed."],
  [14.35, 16.15, "Joel claws at the air."],
  [16.15, 18, "Joel tries to bite."],
];
const world = {
  name: "Holding room", background: "#192734", look: { mode: "cine", tone: "aces", exposure: 1.17, bloom: false },
  lights: [
    { type: "hemisphere", sky: "#c6ddf4", ground: "#726770", intensity: 1.25 },
    { type: "directional", color: "#ffdbb8", intensity: 2.45, pos: [8, 6, 5], target: [5, 0, 0], castShadow: true },
    { type: "directional", color: "#96ccff", intensity: 2, pos: [2, 4, -4], target: [5, 1, 0] },
  ],
  prefabs: [
    { type: "floor_plane", pos: [5, 0, 0], size: [60, 36], color: "#495867" },
    { id: "north", type: "wall_box", pos: [5, 2.5, -3.5], size: [44, 5, 0.14], color: "#344758" },
    { id: "south", type: "wall_box", pos: [5, 2.5, 5.5], size: [44, 5, 0.14], color: "#344758" },
    { id: "west", type: "wall_box", pos: [-5, 2.5, 0], size: [0.14, 5, 14], color: "#3f5264" },
    { id: "east", type: "wall_box", pos: [14, 2.5, 0], size: [0.14, 5, 14], color: "#3f5264" },
    { id: "rail", type: "wall_box", showAt: 13.6, pos: [9.63, 0.86, 0.29], size: [0.045, 1.72, 0.045], color: "#87939b" },
  ],
};
const shot = (t0, t1, pos0, look0, pos1 = pos0, look1 = look0) => ({ t0, t1, pos0, look0, pos1, look1 });
const scene = { id: "s01", title: world.name, duration: 18, actors, items: [
  { id: "link", kit: { id: "cutters_lock", variant: "cuffs" }, at: { actor: "joel", wrists: true, rail: [9.63, 0.96, 0.29] } },
], camera: { fov: 39, shots: [
  shot(0, 2.8, [1.62, 1.48, 2.64], [0, 0.96, 0.08], [1.12, 1.37, 2.22], [0, 1.13, 0.11]),
  shot(2.8, 4.5, [-1.81, 1.25, 1.76], [0, 1.15, 0.22]),
  shot(4.5, 6.05, [1.92, 1.37, 1.04], [0, 1.19, 0.34]),
  shot(6.05, 7.6, [1.58, 1.45, 2.75], [0, 0.89, 0.08], [1.58, 1.45, 3.73], [0, 0.89, 1]),
  shot(7.6, 10.4, [3.56, 1.45, -2.06], [5, 1.06, 0], [3.19, 1.25, -1.64]),
  shot(10.4, 11.95, [6.93, 1.39, 1.24], [5, 1.16, 0.26]),
  shot(11.95, 13.6, [7.36, 1.35, -1.88], [5, 0.92, 0.02], [7.36, 1.35, -0.9], [5, 0.92, 1]),
  shot(13.6, 16.15, [10.85, 1.44, 2.72], [10, 1.01, 0.18], [11.36, 1.34, 2.23]),
  shot(16.15, 18, [11.82, 1.42, 1.45], [10, 1.16, 0.17]),
] } };
compileSurvival({ scene, world, people, D: scene.duration,
  L: cues.map(([a, b, text]) => ({ a, b, text })), subjectOf: () => null });
export { scene, cast, world };
