// Writes and verifies the H3 Living Crowd + Evacuation + Bottleneck + Handoff demo stage `episodes/_h3_crowd_living_test/`:
//   - 48 living commuters evacuating a concourse along a `flow` through `gym_doors` bottleneck into the street
//   - 18 zombies (`target: "living"`) chasing from the side corridor, triggering panic + reactive `CS_FLEE`
//   - Doorway congestion triggers `CS_SQUEEZE` jostle + tangential slip without wall clipping or overlapping
//   - Victim handoff (`handoffs`): member 12 is cleanly separated into full actor `victim1` at t = 5.5 s
//     (crowd member becomes `visible: false`; full actor `victim1` appears at the exact coordinate & palette
//      and plays existing `arm_guard_bitten` -> `bitten_recoil_arm` -> `turn_fast` -> `z_idle` against `biter1`)
//
//   node pipeline/h3/motion-crowd-living.mjs
//   node pipeline/h3/validate.mjs episodes/_h3_crowd_living_test
//   node pipeline/h3/motion-check.mjs episodes/_h3_crowd_living_test
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, ensureDir } from "../lib/common.mjs";

const ENGINE = path.join(ROOT, "channel", "h3", "engine");
const imp = (f) => import(pathToFileURL(path.join(ENGINE, f)).href);
const {
  compileCrowds,
  CS_WALK,
  CS_PANIC_RUN,
  CS_FLEE,
  CS_SQUEEZE,
  CS_DEAD,
  CS_FALL,
} = await imp("crowd-sim.js");

const OUT = path.join(ROOT, "episodes", "_h3_crowd_living_test");
const DURATION = 14.0;
const R = Math.PI / 2;
const HANDOFF_T = 5.5;

const world = {
  name: "H3 Living Crowd Evacuation & Handoff demo",
  background: "#6c788a",
  fog: { color: "#6c788a", density: 0.018 },
  textures: {
    floorConcrete: { file: "common/floor_concrete.jpg", repeatX: 1, repeatY: 1 },
    wallCorridor: { file: "common/wall_corridor.jpg", repeatX: 1, repeatY: 1 },
    steelDoor: { file: "common/steel_door.jpg", repeatX: 1, repeatY: 1 },
  },
  lights: [
    { type: "hemisphere", sky: "#b8cde0", ground: "#353c44", intensity: 0.95 },
    { id: "keyDir", type: "directional", color: "#fff2df", intensity: 1.35, pos: [-8, 12, 9], target: [2, 0.8, 0], castShadow: true, shadowSize: 2048, bounds: [-22, 22, 16, -16], far: 44 },
  ],
  prefabs: [
    { type: "floor_plane", pos: [2, 0, 0], size: [40, 26], tex: "floorConcrete", repeat: [14, 10], color: "#626a72" },
    { id: "north_wall", type: "wall_box", pos: [2, 1.8, -6.5], size: [34, 3.6, 0.3], tex: "wallCorridor", repeat: [10, 1], collider: "solid" },
    // Dividing wall at x = 4.2 with doorway opening z in [-1.2..1.2]
    { id: "div_n", type: "wall_box", pos: [4.2, 1.8, -3.85], size: [0.3, 3.6, 5.3], tex: "wallCorridor", repeat: [2, 1], collider: "solid" },
    { id: "div_s", type: "wall_box", pos: [4.2, 1.8, 3.85], size: [0.3, 3.6, 5.3], tex: "wallCorridor", repeat: [2, 1], collider: "solid" },
    {
      id: "gym_doors",
      type: "gym_double_doors",
      pos: [4.2, 0, 0],
      rotY: -R,
      state: "open",
      openInterior: true,
    },
  ],
};

const baseCrowds = [
  {
    id: "commuters",
    kind: "living",
    count: 48,
    seed: 77,
    maxNear: 10,
    lodDist: [9.0, 60],
    pace: "walk",
    panicAt: 1.8,
    fleeZombies: true,
    spawn: { box: [-8.5, -4.5, 2.2, 4.5], spacing: 0.58 },
    flow: [
      { door: "gym_doors", radius: 1.3 },
      { to: [12.5, 0.0], radius: 1.5 },
    ],
    handoffs: [{ actor: "victim1", at: HANDOFF_T, member: 12 }],
  },
  {
    id: "pursuers",
    kind: "zombie",
    count: 18,
    seed: 204,
    maxNear: 6,
    lodDist: [9.0, 60],
    pace: "z_chase",
    t0: 1.5,
    spawn: { box: [-12.5, -4.8, -9.2, 4.8], spacing: 0.62 },
    target: { crowd: "commuters" },
  },
];

// Pass 1: run crowd-sim in plain Node to read exact handoff position & palette for victim1
const preSim = compileCrowds({
  sceneSpec: { duration: DURATION, actors: { you: { motion: { start: { pos: [7.2, 3.8], yaw: -2.2 }, segs: [{ t0: 0, clip: "idle_alert" }] } } }, crowds: baseCrowds },
  world,
  actorPosFn: (id) => (id === "you" ? { x: 7.2, z: 3.8 } : null),
});
const hp = preSim.handoffPose("victim1");
if (!hp) throw new Error("Expected handoffPose('victim1') from preSim");

const vx = Number(hp.x.toFixed(3));
const vz = Number(hp.z.toFixed(3));
const vyaw = Number(hp.yaw.toFixed(3));
const evPre = preSim.evalMember(hp.memberIdx, HANDOFF_T - 0.8);
// Place biter1 chasing from 1.6 m behind victim1's t=4.7s position
const bx = Number((evPre.x - Math.sin(vyaw) * 1.6).toFixed(3));
const bz = Number((evPre.z - Math.cos(vyaw) * 1.6).toFixed(3));
const byaw = Number(Math.atan2(vx - bx, vz - bz).toFixed(3));

const cast = {
  rig: "d",
  actors: {
    you: { height: 1.02, hoodie: "#a4462e", trousers: "#1c1e23", shoes: "#5d4737", cap: "#1d1f25", expr: "focused" },
    victim1: { height: Number(hp.height.toFixed(2)), shirt: hp.shirt, trousers: hp.trousers, shoes: "#3b2f27", hair: "crop", hairColor: "#231e1b", expr: "panic" },
    biter1: { zombie: true, height: 1.0, shirt: "#5e676d", trousers: "#2d3548", shoes: "#3d3129", expr: "dead_snarl" },
  },
};

const cam = (t0, t1, pos0, look0, pos1 = pos0, look1 = look0, fov = 48) => ({ t0, t1, fov, pos0, pos1, look0, look1, ease: "smoothstep" });

const scene = {
  title: "H3 Living Crowd Evacuation & Handoff demo",
  duration: DURATION,
  capsuleRadius: 0.2,
  audio: {},
  actors: {
    you: {
      motion: {
        start: { pos: [7.2, 3.8], yaw: -2.2 },
        segs: [{ t0: 0, clip: "idle_alert", face: [4.2, 0] }],
      },
    },
    victim1: {
      showAt: HANDOFF_T,
      motion: {
        start: { pos: [vx, vz], yaw: vyaw },
        segs: [
          { t0: HANDOFF_T, clip: "arm_guard_bitten", fade: 0.15 },
          { t0: HANDOFF_T + 1.5, clip: "bitten_recoil_arm", fade: 0.14 },
          { t0: HANDOFF_T + 2.8, clip: "turn_fast", fade: 0.2 },
          { t0: HANDOFF_T + 5.5, clip: "z_idle", fade: 0.3 },
        ],
      },
    },
    biter1: {
      showAt: HANDOFF_T - 0.8,
      motion: {
        start: { pos: [bx, bz], yaw: byaw },
        segs: [
          { t0: HANDOFF_T - 0.8, clip: "z_chase", to: { actor: "victim1", gap: 0.86 }, arrive: HANDOFF_T, fade: 0.2 },
          { t0: HANDOFF_T, clip: "z_grab_front", to: { actor: "victim1", gap: 0.8 }, fade: 0.14 },
          { t0: HANDOFF_T + 0.6, clip: "z_arm_bite", fade: 0.25 },
          { t0: HANDOFF_T + 1.46, clip: "z_stagger_back", fade: 0.24 },
          { t0: HANDOFF_T + 2.4, clip: "z_idle", fade: 0.4 },
        ],
      },
    },
  },
  contacts: [
    { kind: "bite", t0: HANDOFF_T + 0.3, t1: HANDOFF_T + 1.5, by: "biter1", on: "victim1", point: "elbowL", hands: [{ point: "handL" }, { point: "elbowL" }], handsFrom: HANDOFF_T + 0.35, fade: 0.25, fadeOut: 0.1 },
    { kind: "hold", t0: HANDOFF_T + 0.25, t1: HANDOFF_T + 1.6, by: "victim1", limb: "handR", on: "biter1", point: "head", offset: [0.06, 0.08, 0.1], strut: 0.92, hand: "flat", fade: 0.25, fadeOut: 0.12, lean: 0 },
  ],
  crowds: baseCrowds,
  camera: {
    fov: 48,
    shots: [
      { ...cam(0, 4.8, [-2.5, 4.6, 8.2], [1.2, 1.0, 0.0], [-1.5, 4.4, 7.8], [2.2, 1.0, 0.0]), cut: { hide: ["div_s"] } },
      cam(4.8, 10.2, [vx + 2.8, 1.9, vz + 3.6], [vx, 1.0, vz], [vx + 2.4, 1.85, vz + 3.2], [vx, 1.0, vz], 44),
      cam(10.2, DURATION, [8.5, 3.8, 7.2], [3.5, 1.0, 0.0], [9.2, 3.9, 6.8], [4.0, 1.0, 0.0], 50),
    ],
  },
};

ensureDir(OUT);
fs.writeFileSync(path.join(OUT, "cast.json"), JSON.stringify(cast, null, 2));
fs.writeFileSync(path.join(OUT, "world.json"), JSON.stringify(world, null, 2));
fs.writeFileSync(path.join(OUT, "scene.json"), JSON.stringify(scene, null, 2));

// Pass 2: Full simulation verification
const actorPosAt = (id, tt) => {
  if (id === "you") return { x: 7.2, z: 3.8 };
  if (id === "victim1") return tt >= HANDOFF_T ? { x: vx, z: vz } : null;
  if (id === "biter1") return tt >= HANDOFF_T - 0.8 ? { x: bx, z: bz } : null;
  return null;
};

const tStart = performance.now();
const sim = compileCrowds({ sceneSpec: scene, world, actorPosFn: actorPosAt, rootOf: actorPosAt, cast });
const bakeMs = performance.now() - tStart;

let walkCount = 0, panicCount = 0, fleeCount = 0, squeezeCount = 0, minPairDist = Infinity;
let passedDoor = 0;
for (let i = 0; i < sim.count; i++) {
  const m = sim.members[i];
  if (!m.living) continue;
  let sawWalk = false, sawPanic = false, sawFlee = false, sawSqueeze = false;
  for (let t = 0; t <= DURATION; t += 0.2) {
    const ev = sim.evalMember(i, t);
    if (!ev.visible) continue;
    if (ev.state === CS_WALK) sawWalk = true;
    if (ev.state === CS_PANIC_RUN) sawPanic = true;
    if (ev.state === CS_FLEE) sawFlee = true;
    if (ev.state === CS_SQUEEZE) sawSqueeze = true;
  }
  if (sawWalk) walkCount++;
  if (sawPanic) panicCount++;
  if (sawFlee) fleeCount++;
  if (sawSqueeze) squeezeCount++;
  const endEv = sim.evalMember(i, DURATION);
  if (endEv.visible && endEv.x > 4.4) passedDoor++;
}

for (let t = 0; t <= DURATION; t += 0.5) {
  const active = [];
  for (let i = 0; i < sim.count; i++) {
    const ev = sim.evalMember(i, t);
    if (ev.visible && ev.state !== CS_DEAD && ev.state !== CS_FALL) active.push(ev);
  }
  for (let a = 0; a < active.length; a++) {
    for (let b = a + 1; b < active.length; b++) {
      const d = Math.hypot(active[a].x - active[b].x, active[a].z - active[b].z);
      if (d < minPairDist) minPairDist = d;
    }
  }
}

const hp2 = sim.handoffPose("victim1");
const evBefore = sim.evalMember(hp2.memberIdx, HANDOFF_T - 0.1);
const evAt = sim.evalMember(hp2.memberIdx, HANDOFF_T);
const refA = sim.evalMember(5, 6.2);
sim.evalMember(5, 13.0);
sim.evalMember(5, 0.4);
const refB = sim.evalMember(5, 6.2);
const seekDelta = Math.abs(refA.x - refB.x) + Math.abs(refA.z - refB.z) + Math.abs(refA.state - refB.state);

const assert = (cond, msg) => { if (!cond) { console.error(`FAIL: ${msg}`); process.exit(1); } };
assert(sim.count === 66, `expected 66 members (48 living + 18 zombies), got ${sim.count}`);
assert(walkCount > 0, "expected living members to start in CS_WALK");
assert(panicCount > 20, `expected >20 living members in CS_PANIC_RUN, got ${panicCount}`);
assert(fleeCount > 0, `expected >0 living members reacting with CS_FLEE to zombies, got ${fleeCount}`);
assert(squeezeCount > 0, `expected >0 living members in CS_SQUEEZE at bottleneck, got ${squeezeCount}`);
assert(passedDoor > 20, `expected >20 living commuters through doorway, got ${passedDoor}`);
assert(minPairDist >= 0.25, `minPairDist ${minPairDist.toFixed(3)}m too tight`);
assert(evBefore.visible === true && evAt.visible === false, "handoff member should be visible before HANDOFF_T and hidden at HANDOFF_T");
assert(Math.hypot(hp2.x - vx, hp2.z - vz) < 0.08, `handoffPose (${hp2.x.toFixed(3)}, ${hp2.z.toFixed(3)}) should stay aligned with victim1 start.pos (${vx}, ${vz})`);
assert(seekDelta === 0, `seekDelta must be 0, got ${seekDelta}`);

console.log(`[LIVING CROWD DEMO] Wrote ${OUT}`);
console.log(`  Members: ${sim.count} (48 living + 18 zombies) · Bake time: ${bakeMs.toFixed(1)} ms`);
console.log(`  Living states: walk=${walkCount} · panicRun=${panicCount} · fleeZombies=${fleeCount} · squeeze=${squeezeCount} · passedDoor=${passedDoor}`);
console.log(`  Handoff victim1 @ ${HANDOFF_T}s: pos=(${vx}, ${vz}), visibleBefore=${evBefore.visible}, visibleAt=${evAt.visible}`);
console.log(`  minUprightDist=${minPairDist.toFixed(3)}m · seekDelta=${seekDelta}`);
