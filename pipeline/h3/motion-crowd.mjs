// Writes and verifies the H3 Crowd Engine demo stage `episodes/_h3_crowd_test/` (gap #13):
//   - 60 zombies across 2 crowds (LOD0 pooled rig3 near camera + LOD1 11-draw-call InstancedMesh far)
//   - Auto capsule separation + tangential slip (anti-clumping / anti-overlap)
//   - Two-way door interaction: 32 zombies press/bang `gym_doors`, bow the leaves, burst the bolt open, and pour through
//   - fireAreas integration: fuel_sheet ignites at 7.8 s -> timid zombies flee, charging horde catches fire en masse,
//     staggers, crumples, and chars without using bone anchors; grenade blast at 13.5 s throws & knocks down survivors
//
//   node pipeline/h3/motion-crowd.mjs
//   node pipeline/h3/validate.mjs episodes/_h3_crowd_test
//   node pipeline/h3/build.mjs episodes/_h3_crowd_test
//   node pipeline/h3/fx-seek-check.mjs episodes/_h3_crowd_test --at 9.5
//   node pipeline/h3/snapshot.mjs episodes/_h3_crowd_test --at "0.5,2.5,5.2,9.5,14.2"
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, ensureDir } from "../lib/common.mjs";

const ENGINE = path.join(ROOT, "channel", "h3", "engine");
const imp = (f) => import(pathToFileURL(path.join(ENGINE, f)).href);
const { compileCrowds, CS_DEAD, CS_FALL, CS_BANG, CS_BURN, CS_FLEE } = await imp("crowd-sim.js");

const OUT = path.join(ROOT, "episodes", "_h3_crowd_test");
const DURATION = 17.5;
const R = Math.PI / 2;

const cast = {
  rig: "d",
  actors: {
    you: {
      height: 1.02,
      hoodie: "#a4462e",
      trousers: "#1c1e23",
      shoes: "#5d4737",
      cap: "#1d1f25",
      backpack: "#4b4737",
      pistol: true,
      expr: "focused",
    },
  },
};

const world = {
  name: "H3 Crowd Engine demo (60 zombies: door burst + fuel sheet mass burn + grenade)",
  background: "#0b1116",
  fog: { color: "#0b1116", density: 0.022 },
  textures: {
    floorConcrete: { file: "common/floor_concrete.jpg", repeatX: 1, repeatY: 1 },
    wallCorridor: { file: "common/wall_corridor.jpg", repeatX: 1, repeatY: 1 },
    steelDoor: { file: "common/steel_door.jpg", repeatX: 1, repeatY: 1 },
  },
  lights: [
    { type: "hemisphere", sky: "#8fb3be", ground: "#2b3538", intensity: 0.9 },
    { id: "keyDir", type: "directional", color: "#e8f2f0", intensity: 1.15, pos: [-6, 11, 8], target: [2, 0.8, 0], castShadow: true, shadowSize: 2048, bounds: [-18, 18, 14, -14], far: 36 },
    { type: "point", color: "#cfe8ec", intensity: 1.6, distance: 14, decay: 1.4, pos: [-3.5, 3.2, 0] },
    { type: "point", color: "#cfe8ec", intensity: 1.5, distance: 14, decay: 1.4, pos: [6.0, 3.4, 0] },
  ],
  prefabs: [
    { type: "floor_plane", pos: [3, 0, 0], size: [34, 24], tex: "floorConcrete", repeat: [12, 8], color: "#586268" },
    { id: "back_wall", type: "wall_box", pos: [3, 1.8, -7.2], size: [32, 3.6, 0.3], tex: "wallCorridor", repeat: [8, 1], collider: "solid" },
    // Corridor dividing wall with doorway at z in [-1.2..1.2]
    { id: "div_n", type: "wall_box", pos: [4.2, 1.8, -4.2], size: [0.3, 3.6, 6.0], tex: "wallCorridor", repeat: [2, 1], collider: "solid" },
    { id: "div_s", type: "wall_box", pos: [4.2, 1.8, 4.2], size: [0.3, 3.6, 6.0], tex: "wallCorridor", repeat: [2, 1], collider: "solid" },
    {
      id: "gym_doors",
      type: "gym_double_doors",
      pos: [4.2, 0, 0],
      rotY: -R,
      hideSilhouettes: true,
      openInterior: true,
      booms: [1.1, 2.3, 3.4],
    },
  ],
};

const cam = (t0, t1, pos0, look0, pos1 = pos0, look1 = look0, fov = 48) => ({ t0, t1, fov, pos0, pos1, look0, look1, ease: "smoothstep" });

const scene = {
  title: "H3 Crowd Engine demo",
  duration: DURATION,
  capsuleRadius: 0.2,
  audio: {},
  fxWind: [0.3, 0.05],
  actors: {
    you: {
      motion: {
        start: { pos: [-4.5, 0.2], yaw: R },
        segs: [
          { t0: 0, clip: "idle_alert" },
          { t0: 6.2, clip: "walk", to: [-5.8, -1.2], arrive: 7.4, fade: 0.35 },
          { t0: 7.4, clip: "idle_alert", face: [2.0, 0], fade: 0.3 },
        ],
        upper: [
          { t0: 0.5, clip: "pistol_aim", fade: 0.2 },
          { t0: 11.8, clip: null, fade: 0.35 },
        ],
      },
    },
  },
  crowds: [
    {
      id: "horde_door",
      count: 32,
      seed: 42,
      rig: "d",
      maxNear: 6,
      lodDist: [7.5, 50],
      pace: "z_chase",
      fearless: true, // door horde keeps surging into the corridor
      spawn: { box: [5.1, -3.8, 12.2, 3.8], spacing: 0.58 },
      targets: [
        { t: 0, door: "gym_doors", pace: "z_chase" },
        { t: 4.8, to: [-1.5, 0], pace: "z_chase" },
      ],
      doorBreak: { gym_doors: { threshold: 4.0, hold: 2.8 } },
    },
    {
      id: "horde_flank",
      count: 28,
      seed: 108,
      rig: "d",
      maxNear: 4,
      lodDist: [7.5, 50],
      pace: "z_shamble",
      fleeFire: true,
      t0: 2.5,
      spawn: { box: [1.6, 2.5, 4.0, 6.8], spacing: 0.58 },
      target: { actor: "you" },
    },
  ],
  fx: [
    { kind: "molotov", by: "you", t: 7.4, to: [0.8, 0.0], spread: 2.3, dur: 9.0, flee: true, fleeR: 5.5 },
    { kind: "grenade", by: "you", t: 12.6, to: [1.8, -0.4], fuse: 1.1, size: 1.0, roll: 0.5 },
  ],
  camera: {
    fov: 48,
    shots: [
      // Shot 1: angle on the corridor + bowing doors before break
      cam(0, 4.5, [-2.8, 2.1, 5.2], [4.2, 1.1, 0], [-2.3, 2.0, 4.8], [4.2, 1.1, 0]),
      // Shot 2: wider view as the doors burst open and 32 zombies surge out
      cam(4.5, 8.2, [-4.2, 2.6, 6.4], [2.4, 0.9, 0.2], [-4.6, 2.6, 6.6], [1.6, 0.9, 0.2], 50),
      // Shot 3: fuel sheet ignites -> mass burn + flankers shying away
      cam(8.2, 13.0, [-5.2, 4.1, 7.8], [1.0, 0.7, 0.4], [-4.8, 3.9, 7.4], [0.8, 0.7, 0.4], 50),
      // Shot 4: grenade blast + charred heap aftermath
      cam(13.0, DURATION, [-4.8, 3.8, 7.6], [1.6, 0.6, 0.0], [-4.4, 3.6, 7.2], [1.8, 0.6, 0.0], 50),
    ],
  },
};

ensureDir(OUT);
fs.writeFileSync(path.join(OUT, "cast.json"), JSON.stringify(cast, null, 2));
fs.writeFileSync(path.join(OUT, "world.json"), JSON.stringify(world, null, 2));
fs.writeFileSync(path.join(OUT, "scene.json"), JSON.stringify(scene, null, 2));

// Self-check simulation metrics in plain Node
const tStart = performance.now();
const youPos = (id, tt) => (tt < 6.2 ? { x: -4.5, z: 0.2 } : tt < 7.4 ? { x: -4.5 - ((tt - 6.2) / 1.2) * 1.3, z: 0.2 - ((tt - 6.2) / 1.2) * 1.4 } : { x: -5.8, z: -1.2 });
const sim = compileCrowds({ sceneSpec: scene, world, actorPosFn: youPos, rootOf: youPos });
const bakeMs = performance.now() - tStart;

let bangCount = 0, burnCount = 0, deadCount = 0, fleeCount = 0, minPairDist = Infinity;
for (let i = 0; i < sim.count; i++) {
  let sawBang = false, sawBurn = false, sawFlee = false;
  for (let t = 0; t <= DURATION; t += 0.2) {
    const ev = sim.evalMember(i, t);
    if (ev.state === CS_BANG) sawBang = true;
    if (ev.state === CS_BURN) sawBurn = true;
    if (ev.state === CS_FLEE) sawFlee = true;
  }
  if (sawBang) bangCount++;
  if (sawBurn) burnCount++;
  if (sawFlee) fleeCount++;
  if (sim.evalMember(i, DURATION).state === CS_DEAD) deadCount++;
}
for (let t = 0; t <= DURATION; t += 0.5) {
  const active = [];
  for (let i = 0; i < sim.count; i++) {
    const ev = sim.evalMember(i, t);
    if (ev.state !== CS_DEAD && ev.state !== CS_FALL) active.push(ev);
  }
  for (let a = 0; a < active.length; a++) {
    for (let b = a + 1; b < active.length; b++) {
      const d = Math.hypot(active[a].x - active[b].x, active[a].z - active[b].z);
      if (d < minPairDist) minPairDist = d;
    }
  }
}

const dPre = sim.doorState("gym_doors", 2.5);
const dPost = sim.doorState("gym_doors", 5.5);
// Seek-invariance check in sim
const refA = sim.evalMember(5, 9.5);
sim.evalMember(5, 16.0);
sim.evalMember(5, 1.0);
const refB = sim.evalMember(5, 9.5);
const seekDelta = Math.abs(refA.x - refB.x) + Math.abs(refA.z - refB.z) + Math.abs(refA.charAmt - refB.charAmt);

console.log(`[CROWD DEMO] Wrote ${OUT}`);
console.log(`  Members: ${sim.count} · Bake time: ${bakeMs.toFixed(1)} ms (for ${DURATION}s @ 10Hz)`);
console.log(`  Door "gym_doors" @ 2.5s: pressure=${dPre.pressure.toFixed(1)}, bow=${dPre.bow.toFixed(3)} rad, broken=${dPre.broken}`);
console.log(`  Door "gym_doors" @ 5.5s: broken=${dPost.broken}, brokenAt=${dPost.brokenAt?.toFixed(2)}s`);
console.log(`  Stats: banging=${bangCount} · fleeingFire=${fleeCount} · burned=${burnCount} · killed=${deadCount} · minUprightDist=${minPairDist.toFixed(3)}m · seekDelta=${seekDelta}`);
