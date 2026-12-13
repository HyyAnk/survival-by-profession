// Reproducible H3 staging fixture. See docs/h3-restraints.md for build commands.
const actors = {}, items = [], cast = { actors: {} }, shots = [];
const rope = { id: "rope", variant: "coil" };
const cuffs = { id: "cutters_lock", variant: "cuffs" };
const tie = { id: "zip_tie", variant: "heavy" };
const tape = { id: "duct_tape", variant: "strip" };

function actor(id, pos, yaw, showAt, hideAt, segs, escort = false) {
  cast.actors[id] = { rig: "d", height: 1, hair: escort ? "crop" : "shaggy",
    hairColor: escort ? "#18191b" : "#332820", jacket: escort ? "#345165" : "#905d40",
    trousers: "#303741", shoes: "#202328", expr: "focused" };
  actors[id] = { showAt, hideAt, motion: { start: { pos, yaw }, segs } };
  return actors[id].motion;
}
function wear(id, restraint, kit = rope) {
  items.push({ id: id + "_" + restraint, kit, at: { actor: id, restraint } });
}
function shot(t0, t1, pos0, look0, pos1 = pos0, look1 = look0) {
  shots.push({ t0, t1, pos0, look0, pos1, look1 });
}

function pair(x, start, back) {
  const who = back ? "rear" : "front", giver = who + "_helper", item = who + "_cuffs";
  const end = start + 7, suffix = back ? "_back" : "";
  const helper = actor(giver, [x, back ? -0.87 : 0.91], back ? 0 : Math.PI, start, end, [
    { t0: start, clip: "cuff_wrists" }, { t0: start + 2.6, clip: "idle_alert" },
    { t0: start + 4.8, clip: "uncuff" },
  ], true);
  actor(who, [x, 0], 0, start, end, [
    { t0: start, clip: "cuffed" + suffix }, { t0: start + 2.6, clip: "bound" + suffix + "_struggle" },
    { t0: start + 4.8, clip: "released" + suffix },
  ]);
  items.push({ id: item, kit: cuffs, at: { actor: giver, hand: "R" } });
  helper.items = ["bind", "unbind"].map(act => ({ act, t: "clip", item, to: { actor: who } }));
}

pair(-5, 0, false);
shot(0, 2.6, [-2.55, 1.45, 0.72], [-5, 1.24, 0.5], [-2.89, 1.31, 0.68], [-5, 1.25, 0.45]);
shot(2.6, 4.8, [-3.02, 1.38, 1.52], [-5, 1.27, 0.16]);
shot(4.8, 7, [-3.94, 1.22, 0.55], [-5, 0.98, 0.39]);
pair(0, 7, true);
shot(7, 9.6, [2.55, 1.45, -0.65], [0, 1.24, -0.37], [2.18, 1.34, -0.81], [0, 1.28, -0.28]);
shot(9.6, 11.8, [2.12, 1.34, -1.32], [0, 1.27, -0.18]);
shot(11.8, 14, [1.06, 1.22, -0.55], [0, 0.98, -0.28]);

// Two parallel paths and a tracked hand contact, not a baked-in second skeleton.
const walk = (clip, x, z) => [{ t0: 14, clip, to: [x, z + 2.7], arrive: 17.2 }];
actor("walker", [8, -1.4], 0, 14, 17.2, walk("bound_back_walk", 8, -1.4));
wear("walker", "wrists", cuffs);
const guard = actor("guard", [8.65, -1.56], 0, 14, 17.2, walk("escort_walk", 8.65, -1.56), true);
guard.reach = [{ t0: 14, t1: 17.2, limb: "handR", target: { actor: "walker", point: "elbowL" },
  fade: 0.15, fadeOut: 0.15, surface: 0.075, hand: "grab", lean: 0.2 }];
shot(14, 17.2, [7.28, 1.52, 1.62], [8.325, 0.94, -1.4], [7.28, 1.52, 4.32], [8.325, 0.94, 1.3]);

function pose(id, clip, x, t0, t1) {
  return actor(id, [x, 0], 0, t0, t1, [{ t0: 0, clip }]);
}
pose("kneel", "bound_kneel", -3.8, 17.2, 19.5);
pose("kneelRear", "bound_back_kneel", -2.5, 17.2, 19.5);
actors.kneelRear.motion.start.yaw = Math.PI;
wear("kneel", "wrists", tie);
wear("kneelRear", "wrists", cuffs);
shot(17.2, 19.5, [-2.25, 1.3, 2.58], [-3.15, 0.69, 0], [-2.65, 1.25, 2.52]);
pose("lying", "bound_lie", -9.6, 19.5, 22);
pose("legs", "ankles_bound_lie", -8.34, 19.5, 22);
wear("lying", "wrists");
wear("lying", "ankles");
wear("legs", "ankles", tie);
shot(19.5, 22, [-7.64, 2.72, 1.52], [-8.97, 0.1, 0], [-8.55, 3.02, 1.48]);
pose("seated", "bound_chair", 3, 22, 25);
wear("seated", "wrists", tie);
wear("seated", "chair");
wear("seated", "ankles");
wear("seated", "mouth", tape);
pose("upright", "bound_post", 4.38, 22, 25);
wear("upright", "wrists");
wear("upright", "post");
shot(22, 25, [5.72, 1.4, 2.57], [3.72, 0.94, -0.2], [4.91, 1.26, 2.95]);
const escape = actor("escape", [12, 0], 0, 25, 28, [
  { t0: 0, clip: "bound_stand" }, { t0: 25.38, clip: "bound_break_free" },
]);
wear("escape", "wrists", tie);
escape.items = [{ t: "clip", act: "unbind", item: "escape_wrists", to: { actor: "escape" } }];
shot(25, 28, [12.95, 1.36, 1.65], [12, 1.22, 0.12], [12.65, 1.34, 2.22]);

const world = {
  name: "Restraint motion study", background: "#27333d",
  look: { mode: "cine", tone: "aces", exposure: 1.22, bloom: false },
  lights: [
    { type: "hemisphere", sky: "#dceeff", ground: "#777378", intensity: 1.4 },
    { type: "directional", color: "#ffe8cc", intensity: 2.4, pos: [4, 8, 5], target: [0, 0, 0], castShadow: true },
    { type: "directional", color: "#b3d8ff", intensity: 1.5, pos: [-2, 4, -5], target: [0, 1, 0] },
  ],
  prefabs: [
    { type: "floor_plane", pos: [0, 0, 0], size: [85, 65], color: "#606d75" },
    { id: "side", type: "wall_box", pos: [-13, 2, 4], size: [0.14, 4, 15], color: "#4b5d68" },
    { id: "wall", type: "wall_box", pos: [0, 1.7, -3.5], size: [85, 3.4, 0.14], color: "#56626c" },
    { id: "post", type: "wall_box", pos: [4.38, 1.15, -0.21], showAt: 22, size: [0.14, 2.3, 0.14], color: "#60473a" },
  ],
};
const scene = { id: "s01", title: world.name, duration: 28, actors, items,
  placedItems: [{ id: "chair", showAt: 22, kit: { id: "furniture", variant: "chair" }, pos: [3, 0, -0.38], rotY: 0 }],
  camera: { fov: 39, shots } };
export { cast, scene, world };
