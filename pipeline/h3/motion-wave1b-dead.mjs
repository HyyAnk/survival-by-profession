// Writes the H3 test stage `episodes/_h3_wave1b_dead/`: wave 1 (rest) of the move list, the dead side
// (channel/h3/engine/clips/zombie-wave1b.js) —
//   A) at a barrier: two dead pound a door (z_bang), two strain at a chest-high barricade (z_strain) and one reaches
//      through bars (z_reach_through) at the living behind them
//   B) on a body: one kneels over a body tearing at it (z_crouch_over + bite), one is on top of a living one that
//      holds its face off (z_on_top + holds with struts + bite)
//   C) low: a legless one drags itself to a living one and claws at its foot (z_drag_self -> z_floor_claw + strikes);
//      one on the floor grabs a runner's ankle and trips it (z_ankle_grab + holds + fall cause "trip")
//   D) a head blow slumps one down a wall (attack with fall "z_wall_slump"); a living one knocked out against a wall
//      (its twin `wall_slump`)
//   E) a blow at the knees puts one on its back: it rolls onto its front, hauls itself round and crawls back at the
//      one who struck it (z_roll_prone_turn -> z_crawl -> z_floor_claw)
//   node pipeline/h3/motion-wave1b-dead.mjs     then node pipeline/h3/motion-check.mjs episodes/_h3_wave1b_dead
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, ensureDir } from "../lib/common.mjs";

const ENGINE = path.join(ROOT, "channel", "h3", "engine");
const imp = (f) => import(pathToFileURL(path.join(ENGINE, f)).href);
const { getClip } = await imp("clips/index.js");
const { dimsForRig } = await imp("motion-ik.js");
const { compileSceneTracks, evalTrack, worldJoints } = await imp("motion-track.js");

const OUT = path.join(ROOT, "episodes", "_h3_wave1b_dead");
const R = Math.PI / 2;
const DURATION = 23;
const CUT = [4.5, 7.5, 12.6, 15.6];

const ZLOOK = [{ shirt: "#8f8676" }, { coat: "#4d5257", hair: "messy_zombie", hairColor: "#282c26" }, { shirt: "#725056", hair: "curly_bun", hairColor: "#1d1714" }, { shirt: "#5f6b52" }];
const dead = (i) => ({ zombie: true, height: 0.98 + (i % 3) * 0.02, expr: "dead_snarl", trousers: ["#2d3548", "#2f3238", "#3a3530"][i % 3], shoes: "#4e3c2f", ...ZLOOK[i % 4] });
const cast = {
  rig: "d",
  actors: {
    lv1: { height: 0.99, coat: "#4a4038", trousers: "#1c1e23", shoes: "#3b2f27", hair: "crop", hairColor: "#2a2422", expr: "panic" },
    lv2: { height: 1.0, hoodie: "#3a3e47", trousers: "#1c1e23", shoes: "#5d4737", cap: "#1d1f25", expr: "panic" },
    vic: { height: 0.98, shirt: "#5a6f86", trousers: "#2b2f36", shoes: "#3b2f27", hair: "crop", hairColor: "#3a2a20", expr: "dead_closed" },
    pin: { height: 1.0, hoodie: "#6b4a3a", trousers: "#1c1e23", shoes: "#3b2f27", hair: "crop", hairColor: "#1a1614", expr: "panic" },
    lv3: { height: 1.01, coat: "#3c4a3c", trousers: "#22262b", shoes: "#3b2f27", cap: "#2d2a26", expr: "focused" },
    rn: { height: 0.99, shirt: "#8a4a3a", trousers: "#22262b", shoes: "#5d4737", hair: "crop", hairColor: "#2a2422", expr: "panic" },
    hb: { height: 1.03, shirt: "#324c64", vest: "#1e242a", hair: "swept_crop", hairColor: "#282320", trousers: "#1c2530", shoes: "#22262b", melee: "bat", expr: "grim" },
    lw: { height: 0.98, coat: "#56483e", trousers: "#1c1e23", shoes: "#3b2f27", hair: "crop", hairColor: "#2a2422", expr: "panic" },
    hc: { height: 1.0, hoodie: "#2f3b4a", trousers: "#1c2530", shoes: "#22262b", cap: "#1d1f25", melee: "pipe", expr: "grim" },
    ...Object.fromEntries(["zb1", "zb2", "zs1", "zs2", "zr", "zc", "zt", "zd", "za", "zw", "zk"].map((id, i) => [id, dead(i)])),
  },
};
const dimsOf = (id) => dimsForRig(cast.rig, cast.actors[id]);
const clip = (n) => getClip(n);

const h = (i, n) => {
  const x = Math.sin((i + 1) * n) * 43758.5453;
  return x - Math.floor(x);
};
const orbs = [];
for (let i = 0; i < 40; i++) {
  const teal = i % 5 === 3;
  orbs.push({ type: "glow_orb", pos: [-8 + h(i, 12.9898) * 60, 2.4 + h(i, 78.233) * 3.2, -9 - h(i, 39.425) * 8], r: 0.08 + h(i, 4.1) * 0.12, color: teal ? "#6fc7ff" : "#ffae55", power: teal ? 3.2 : 4.2 });
}
const prefabs = [
  { type: "floor_plane", pos: [20, 0, 0], size: [120, 60], tex: "floorConcrete", repeat: [28, 14], color: "#566070" },
  { type: "wall_box", pos: [20, 5, -18], size: [120, 10, 0.2], tex: "wallHall", repeat: [16, 2] },
];
const box = (pos, size, color) => prefabs.push({ type: "wall_box", pos, size, tex: "wallHall", repeat: [1, 1], color });

// ---------------------------------------------------------------------------
const actors = {};
const contacts = [];
const pose = (id, x, z, yaw, segs, extra = {}) => (actors[id] = { motion: { start: { pos: [x, z], yaw }, segs: typeof segs === "string" ? [{ t0: 0, clip: segs }] : segs, ...extra } });
const head = (id) => ({ actor: id, point: "head" });
// the face of a barrier lies `barrier.z` (figure metres) in front of the body: root = face + that x scale, facing it
const before = (id, clipName, face) => face + clip(clipName).barrier.z * dimsOf(id).scale;

// --- A) at a barrier (everything faces -z: the barriers stand along z = -2)
// a door in a wall (the wall front at z -2.1, the door panel proud of it)
box([-0.5, 1.4, -2.2], [4.0, 2.8, 0.2]);
box([0.1, 1.05, -2.08], [1.3, 2.1, 0.06], "#5b4636");
const DOOR = -2.05;
pose("zb1", -0.25, before("zb1", "z_bang", DOOR), Math.PI, "z_bang");
// (the second one is out of step with the first: its loop starts 0.45 s in)
pose("zb2", 0.5, before("zb2", "z_bang", DOOR), Math.PI, [{ t0: 0, clip: "z_bang", offset: 0.45 }]);
// a chest-high barricade, the living one behind it backing off; the dead strain over it at him
const FENCE_Y = clip("z_strain").barrier.y * dimsOf("zs1").scale;
box([4.8, FENCE_Y / 2, -2.0], [2.4, FENCE_Y, 0.08], "#6a5a48");
const FENCE = -1.96;
pose("zs1", 4.4, before("zs1", "z_strain", FENCE), Math.PI, "z_strain", { look: [{ t0: 0, t1: DURATION, target: head("lv1"), weight: 0.8 }] });
pose("zs2", 5.25, before("zs2", "z_strain", FENCE), Math.PI, [{ t0: 0, clip: "z_strain", offset: 0.7 }], { look: [{ t0: 0, t1: DURATION, target: head("lv1"), weight: 0.8 }] });
pose("lv1", 4.85, -3.05, 0, [{ t0: 0, clip: "idle_alert" }, { t0: 1.2, clip: "backpedal", to: [4.85, -3.6], arrive: 2.6, fade: 0.3 }, { t0: 2.6, clip: "hold_off", fade: 0.4 }], { look: [{ t0: 0.5, t1: DURATION, target: head("zs1"), weight: 0.7 }] });
// bars: a grille of thin uprights; the one behind it is out of reach, a hand's breadth past the claws
for (let i = 0; i < 13; i++) box([7.55 + i * 0.16, 1.1, -2.0], [0.035, 2.2, 0.035], "#3a3f45");
box([8.51, 2.22, -2.0], [2.0, 0.06, 0.06], "#3a3f45");
const BARS = -1.98;
pose("zr", 8.42, before("zr", "z_reach_through", BARS), Math.PI, "z_reach_through", { look: [{ t0: 0, t1: DURATION, target: head("lv2"), weight: 0.9 }] });
pose("lv2", 8.5, -2.95, 0, [{ t0: 0, clip: "idle_alert" }, { t0: 0.8, clip: "startle_back", fade: 0.12 }, { t0: 1.32, clip: "idle_alert", fade: 0.4 }], { look: [{ t0: 0.3, t1: DURATION, target: head("zr"), weight: 0.8 }] });

// --- B) on a body
// a body on its back (head toward -z); the dead kneels beside its chest, facing it, tearing at it
pose("vic", 13.5, 0.0, 0, "lie_back");
// (the bite keeps the hips about a torso away from the bite: kneel that far out, or the knees slide out as it fades in)
pose("zc", 14.54, -0.34, -R, "z_crouch_over");
contacts.push({ kind: "bite", t0: 0.4, t1: DURATION, by: "zc", on: "vic", point: "nearest", hands: false, crouch: 0, fade: 0.5 });
// on top of a living one on its back: knees astride its hips, hands pinning its shoulders, the face driven down at
// the face that the two arms below hold off
pose("pin", 16.6, 0.0, 0, "lie_back");
pose("zt", 16.6, 0.12, Math.PI, "z_on_top", { look: [{ t0: 0, t1: DURATION, target: head("pin"), weight: 1 }] });
contacts.push(
  // (no `bite` layer here: it would pull the hips back a standing torso's length from the face — the clip itself drives
  //  the face down at the face; a look turns it onto it)
  { kind: "hold", t0: 0.2, t1: DURATION, by: "zt", limb: "handL", on: "pin", point: "shoulderR", hand: "claw", fade: 0.3 },
  { kind: "hold", t0: 0.2, t1: DURATION, by: "zt", limb: "handR", on: "pin", point: "shoulderL", hand: "claw", fade: 0.3 },
  { kind: "hold", t0: 0.4, t1: DURATION, by: "pin", limb: "handL", on: "zt", point: "head", offset: [-0.13, -0.1, 0], hand: "flat", fade: 0.4 },
  { kind: "hold", t0: 0.4, t1: DURATION, by: "pin", limb: "handR", on: "zt", point: "head", offset: [0.13, -0.1, 0], hand: "flat", fade: 0.4 },
);

// --- C) low on the floor
// a legless one drags itself (facing +x) at a living one, then claws at its foot; the living one jumps back
const DRAG = clip("z_drag_self"), vDrag = (DRAG.stride / DRAG.dur) * dimsOf("zd").k * dimsOf("zd").scale;
const ZD0 = 21.4, LV3 = 24.4, GAP3 = 0.98;
const tArrive = 0.5 + (LV3 - ZD0 - GAP3) / vDrag + 0.5;
const CLAW = clip("z_floor_claw");
const claws = [0.25, 0.74, 1.25, 1.74].map((u) => tArrive + u * CLAW.dur);
pose("zd", ZD0, 2.0, R, [{ t0: 0, clip: "z_prone_reach" }, { t0: 0.5, clip: "z_drag_self", to: { actor: "lv3", gap: GAP3, at: 0.5 }, arrive: tArrive, fade: 0.5 }, { t0: tArrive, clip: "z_floor_claw", fade: 0.45 }],
  { look: [{ t0: 0, t1: claws[1] + 0.5, target: { actor: "lv3", point: "footL" }, weight: 0.5 }] });
contacts.push(...claws.slice(0, 2).map((t, i) => ({ kind: "strike", t, by: "zd", limb: i ? "handL" : "handR", on: "lv3", point: i ? "footR" : "footL", strength: 0.35, lead: 0.16, hold: 0.06, lean: 0 })));
pose("lv3", LV3, 2.0, -R, [{ t0: 0, clip: "idle_alert" }, { t0: claws[1] + 0.05, clip: "startle_back", fade: 0.1 }, { t0: claws[1] + 0.55, clip: "backpedal", to: [LV3 + 1.6, 2.0], arrive: claws[1] + 2.4, fade: 0.25 }, { t0: claws[1] + 2.4, clip: "idle_alert", fade: 0.4 }],
  { look: [{ t0: 1.0, t1: DURATION, target: head("zd"), weight: 0.7 }] });

// one on the floor (facing -z, turned a little toward the run) snatches the ankle of a runner going past, holds it, and the runner goes down
const ZA = [27.6, -0.3], LANE = -1.32, RUN0 = 23.6, RUN_T0 = 8.6, ZA_YAW = Math.PI - 0.55; // (turned a little toward the run: the runner falls on past its head)
pose("za", ZA[0], ZA[1], ZA_YAW, "z_prone_reach");
pose("rn", RUN0, LANE, R, [{ t0: 0, clip: "idle_alert" }, { t0: RUN_T0, clip: "jog", to: [33.5, LANE], arrive: RUN_T0 + 10 / 2.2 + 0.6, fade: 0.3 }]);

// --- D) against a wall
box([36.2, 1.4, -2.2], [5.0, 2.8, 0.2]);
const WALL = -2.1;
// the wall is `-barrier`: the slump keeps the back of the head ~0.3 (figure metres) behind the root
pose("zw", 35.3, WALL + 0.25 * dimsOf("zw").scale, 0, "z_idle", { look: [{ t0: 0, t1: 12.9, target: head("hb"), weight: 0.6 }] });
pose("hb", 35.3, WALL + 2.2, Math.PI, [{ t0: 0, clip: "idle_alert" }]);
contacts.push({ kind: "attack", t: 13.6, by: "hb", on: "zw", move: "bat_side", point: "head", result: "kill", fall: "z_wall_slump" });
// a living one knocked out against the wall (the living twin): it stays down, sitting
pose("lw", 37.4, WALL + 0.25 * dimsOf("lw").scale, 0, "idle_alert");
contacts.push({ kind: "fall", t: 14.4, actor: "lw", cause: "melee", zone: "head", clip: "wall_slump", kill: false, then: [], strength: 0.8 });

// --- E) knocked onto its back by a blow at the knees: rolls over, hauls itself round, crawls back at the one who hit it
const KNEE_T = 17.2;
pose("zk", 40.2, 2.2, R, [{ t0: 0, clip: "z_idle" }, { t0: 15.4, clip: "z_shamble", to: { actor: "hc", gap: 0.6, at: 15.4 }, arrive: KNEE_T + 1.2, through: true, fade: 0.4 }]);
pose("hc", 43.0, 2.2, -R, [{ t0: 0, clip: "idle_alert" }]);
const CRAWL = clip("z_crawl"), vCrawl = (CRAWL.stride / CRAWL.dur) * dimsOf("zk").k * dimsOf("zk").scale;
const ROLL = clip("z_roll_prone_turn");
contacts.push({
  kind: "attack", t: "meet", from: KNEE_T - 1.0, by: "hc", on: "zk", move: "bat_low", point: "kneeL", result: "knockdown",
  then: [
    { dt: 1.45, clip: "z_roll_prone_turn", fade: 0.3 },
    { dt: 1.45 + ROLL.dur, clip: "z_crawl", to: { actor: "hc", gap: 0.95 }, arriveDt: 1.45 + ROLL.dur + 1.1 / vCrawl + 0.5, fade: 0.4 },
    { dt: 1.45 + ROLL.dur + 1.1 / vCrawl + 0.5, clip: "z_floor_claw", fade: 0.5 },
  ],
});

// the runner: find when its trailing ankle passes in front of the hands on the floor, and time the snatch on it
const scene = {
  title: "H3 wave 1 (rest), the dead: barriers, bodies, the floor, the wall slump, the roll",
  duration: DURATION,
  capsuleRadius: 0.2,
  audio: {},
  camera: { fov: 40, shots: [] },
  actors,
  contacts,
};
{
  const tracks = compileSceneTracks(scene, Object.entries(cast.actors), (id, cfg) => dimsForRig(cfg.rig ?? cast.rig, cfg));
  // (the first foot that is planted within 0.4 m of the hands: the hands close on it at the end of its stance, as it
  //  lifts to swing on — and the dead on the floor lies square in front of that spot)
  const tr = tracks.get("rn");
  let best = null;
  for (let t = RUN_T0; t < RUN_T0 + 5 && !(best && best.done); t += 1 / 120) {
    const J = worldJoints(tr, evalTrack(tr, t));
    for (const s of best ? [best.s] : ["L", "R"]) {
      const a = J["an" + s + "P"];
      if (!best && a.y < 0.045 && Math.abs(a.x - ZA[0]) < 0.4) best = { t, s, x: a.x, z: a.z };
      else if (best && a.y < 0.045) best.t = t;
      else if (best) best.done = true;
    }
  }
  const dGrab = clip("z_ankle_grab").range * dimsOf("za").scale;
  actors.za.motion.start.pos = [+(best.x - dGrab * Math.sin(ZA_YAW)).toFixed(3), +(best.z - dGrab * Math.cos(ZA_YAW)).toFixed(3)];
  const grab = clip("z_ankle_grab");
  const tGrab = +best.t.toFixed(3), foot = "foot" + best.s;
  actors.za.motion.segs.push({ t0: +(tGrab - grab.strike.u * grab.dur).toFixed(3), clip: "z_ankle_grab", fade: 0.12 }, { t0: +(tGrab - grab.strike.u * grab.dur + grab.dur).toFixed(3), clip: "z_floor_claw", fade: 0.4 });
  contacts.push(
    { kind: "hold", t0: tGrab - 0.04, t1: tGrab + 0.3, by: "za", limb: "handR", on: "rn", point: foot, hand: "claw", lean: 0, fade: 0.06, fadeOut: 0.22 },
    { kind: "hold", t0: tGrab - 0.02, t1: tGrab + 0.3, by: "za", limb: "handL", on: "rn", point: foot, offset: [0, 0.06, 0], hand: "claw", lean: 0, fade: 0.06, fadeOut: 0.22 },
    { kind: "fall", t: tGrab + 0.05, actor: "rn", cause: "trip", zone: "leg", dir: "front", strength: 0.5,
      then: [{ dt: 1.9, clip: "getup_front", fade: 0.3 }, { dt: 4.0, clip: "idle_alert", fade: 0.4 }, { dt: 4.6, clip: "jog", to: [33.8, LANE - 0.4], arriveDt: 8.2, fade: 0.4 }] },
  );
  actors.za.motion.look = [{ t0: RUN_T0, t1: tGrab + 2.5, target: { actor: "rn", point: foot }, weight: 0.7 }];
  console.log(`[H3 WAVE1B DEAD] ankle grab at ${tGrab}s on ${foot}; drag arrives ${tArrive.toFixed(2)}s`);
}

const cam = (t0, t1, pos0, look0, pos1 = pos0, look1 = look0, fov = 40) => ({ t0, t1, fov, pos0, pos1, look0, look1, ease: "smoothstep" });
scene.camera.shots = [
  cam(0, CUT[0], [-2.6, 2.6, 2.6], [4.2, 1.0, -2.1], [-2.2, 2.4, 2.2], [4.6, 1.0, -2.1]),
  cam(CUT[0], CUT[1], [15.1, 2.6, 4.4], [15.1, 0.3, -0.1], [15.3, 2.4, 4.0], [15.2, 0.3, -0.1]),
  cam(CUT[1], CUT[2], [25.0, 2.8, 6.4], [25.6, 0.4, 0.6], [25.6, 2.6, 6.0], [26.6, 0.4, 0.0]),
  cam(CUT[2], CUT[3], [33.0, 2.0, 2.4], [36.2, 0.9, -1.6], [33.2, 1.9, 2.2], [36.3, 0.8, -1.6]),
  cam(CUT[3], DURATION, [41.8, 2.4, 6.6], [41.6, 0.4, 2.0], [42.0, 2.2, 6.2], [41.9, 0.4, 2.0]),
];
const world = {
  name: "H3 wave 1b test (night lot, cine look)",
  background: "#070b12",
  fog: { color: "#0a111c", density: 0.03 },
  look: { mode: "cine", tone: "aces", exposure: 1.08, env: 0.16, ao: { radius: 0.35, intensity: 1 }, bloom: { strength: 0.3, radius: 0.6, threshold: 1.12 }, dof: null, vignette: 0.35 },
  textures: { floorConcrete: { file: "common/floor_concrete.jpg", repeatX: 1, repeatY: 1 }, wallHall: { file: "common/wall_corridor.jpg", repeatX: 1, repeatY: 1 } },
  lights: [
    { type: "hemisphere", sky: "#6a84b4", ground: "#1b1f2a", intensity: 0.62 },
    { id: "key", type: "directional", color: "#ffe9d2", intensity: 1.9, pos: [30, 11, 13], target: [22, 0.9, 0], castShadow: true, shadowSize: 4096, shadowRadius: 4, bounds: [-30, 30, 14, -14], far: 50 },
    { id: "rimCool", type: "directional", color: "#7fa6ff", intensity: 2.6, pos: [17, 4.2, -3], target: [22, 1, 0.5] },
  ],
  fx: {},
  prefabs: [...prefabs, ...orbs],
};

ensureDir(OUT);
const write = (name, data) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(data, null, 1) + "\n", "utf8");
write("world.json", world);
write("cast.json", cast);
write("scene.json", scene);
console.log(`[H3 WAVE1B DEAD] wrote ${OUT} (${DURATION}s, ${Object.keys(cast.actors).length} actors, ${contacts.length} contacts)`);
