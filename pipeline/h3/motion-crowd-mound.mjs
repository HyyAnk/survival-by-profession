// Writes and verifies the H3 Crowd Mound demo stage `episodes/_h3_crowd_mound_test/`:
//   - 80 zombies banking against a 3.0 m perimeter wall (`outer_wall`), forming a slow-rising pyramid mound
//   - Base layer braces at the wall foot (`CS_PILE_BASE`), trailing waves clamber slowly up the slope (`CS_CLAMBER`),
//     crest climbers reach over the wall top (`CS_TOP_REACH`)
//   - Grenade blast at 14.1 s collapses the mound and drops elevated climbers (`CS_FALL`)
//
//   node pipeline/h3/motion-crowd-mound.mjs
//   node pipeline/h3/validate.mjs episodes/_h3_crowd_mound_test
//   node pipeline/h3/build.mjs episodes/_h3_crowd_mound_test --skip-check
//   node pipeline/h3/fx-seek-check.mjs episodes/_h3_crowd_mound_test --at 9.5
//   node pipeline/h3/snapshot.mjs episodes/_h3_crowd_mound_test --at "2.5,7.0,11.5,14.5"
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, ensureDir } from "../lib/common.mjs";

const ENGINE = path.join(ROOT, "channel", "h3", "engine");
const imp = (f) => import(pathToFileURL(path.join(ENGINE, f)).href);
const { compileCrowds, CS_PILE_BASE, CS_CLAMBER, CS_TOP_REACH, CS_FALL, CS_DEAD } = await imp("crowd-sim.js");

const OUT = path.join(ROOT, "episodes", "_h3_crowd_mound_test");
const DURATION = 18.0;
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
  name: "H3 Crowd Mound demo (80 zombies slow-climbing a 3m perimeter wall + blast collapse)",
  background: "#0b1116",
  fog: { color: "#0b1116", density: 0.02 },
  look: { mode: "cine", tone: "aces", exposure: 1.08, env: 0.18, ao: { radius: 0.35, intensity: 1 }, bloom: { strength: 0.35, radius: 0.6, threshold: 1.08 }, dof: null, vignette: 0.32 },
  textures: {
    floorConcrete: { file: "common/floor_concrete.jpg", repeatX: 1, repeatY: 1 },
    wallCorridor: { file: "common/wall_corridor.jpg", repeatX: 1, repeatY: 1 },
  },
  lights: [
    { type: "hemisphere", sky: "#82a0bd", ground: "#232a30", intensity: 0.8 },
    { id: "keyDir", type: "directional", color: "#ffebd6", intensity: 1.65, pos: [-8, 12, 9], target: [0, 1.2, -1.8], castShadow: true, shadowSize: 4096, shadowRadius: 3, bounds: [-18, 18, 14, -14], far: 40 },
    { id: "rimCool", type: "directional", color: "#79a4ff", intensity: 1.4, pos: [6, 5, -6], target: [0, 1.4, -1.8] },
  ],
  prefabs: [
    { type: "floor_plane", pos: [0, 0, 2], size: [40, 34], tex: "floorConcrete", repeat: [14, 12], color: "#5c656c" },
    { id: "outer_wall", type: "wall_box", pos: [0, 1.5, -2.5], size: [9.6, 3.0, 0.45], tex: "wallCorridor", repeat: [4, 1], collider: "solid", cast: true },
    { id: "side_w", type: "wall_box", pos: [-7.5, 1.5, 2.5], size: [0.35, 3.0, 10.4], tex: "wallCorridor", repeat: [4, 1], collider: "solid" },
    { id: "side_e", type: "wall_box", pos: [7.5, 1.5, 2.5], size: [0.35, 3.0, 10.4], tex: "wallCorridor", repeat: [4, 1], collider: "solid" },
  ],
};

const cam = (t0, t1, pos0, look0, pos1 = pos0, look1 = look0, fov = 46) => ({ t0, t1, fov, pos0, pos1, look0, look1, ease: "smoothstep" });

const scene = {
  title: "H3 Crowd Mound demo",
  duration: DURATION,
  capsuleRadius: 0.2,
  audio: {},
  fxWind: [0.25, 0.05],
  actors: {
    you: {
      motion: {
        start: { pos: [-5.2, 4.0], yaw: 2.3 },
        segs: [
          { t0: 0, clip: "idle_alert", face: [0, -1.5] },
          { t0: 12.6, clip: "idle_alert", face: [0, -1.5], fade: 0.25 },
        ],
        upper: [
          { t0: 0.4, clip: "pistol_aim", fade: 0.2 },
          { t0: 12.6, clip: null, fade: 0.25 },
        ],
      },
    },
  },
  crowds: [
    {
      id: "horde_wall",
      count: 80,
      seed: 21,
      maxNear: 8,
      lodDist: [9.0, 60],
      pace: "z_chase",
      fearless: true,
      spawn: { box: [-3.8, 0.4, 3.8, 10.4], spacing: 0.54 },
      mound: {
        wall: "outer_wall",
        maxHeight: 2.85,
        buildRate: 0.30,
        climbSpeed: 0.46,
        slopeAngle: 38,
        collapseOnBlast: true,
      },
    },
  ],
  fx: [
    { kind: "grenade", by: "you", t: 13.0, to: [0.0, -1.5], fuse: 1.1, size: 1.2, roll: 0.4 },
  ],
  camera: {
    fov: 46,
    shots: [
      // Shot 1: front three-quarter view showing horde banking against the wall & base forming
      cam(0, 5.0, [-4.8, 2.3, 5.2], [0.0, 1.0, -1.4], [-4.4, 2.2, 4.6], [0.0, 1.1, -1.6]),
      // Shot 2: close side-angle inspecting LOD0 rig3 zombies clambering slowly up each other
      cam(5.0, 10.5, [-4.3, 1.9, 1.4], [0.2, 1.45, -1.9], [-4.1, 2.1, 1.1], [0.2, 1.65, -2.0], 44),
      // Shot 3: wider high angle as climbers reach the 3.0 m crest
      cam(10.5, 13.8, [4.6, 3.5, 3.6], [0.0, 1.85, -2.1], [4.4, 3.6, 3.4], [0.0, 1.95, -2.2], 48),
      // Shot 4: grenade blast collapses the mound
      cam(13.8, DURATION, [-4.8, 3.1, 4.6], [0.0, 1.2, -1.5], [-4.5, 2.9, 4.4], [0.0, 0.9, -1.5], 48),
    ],
  },
};

ensureDir(OUT);
fs.writeFileSync(path.join(OUT, "cast.json"), JSON.stringify(cast, null, 2));
fs.writeFileSync(path.join(OUT, "world.json"), JSON.stringify(world, null, 2));
fs.writeFileSync(path.join(OUT, "scene.json"), JSON.stringify(scene, null, 2));

const tStart = performance.now();
const youPos = () => ({ x: -5.2, z: 4.0 });
const sim = compileCrowds({ sceneSpec: scene, world, actorPosFn: youPos, rootOf: youPos });
const bakeMs = performance.now() - tStart;

const ms2 = sim.moundState("horde_wall", 2.5);
const ms7 = sim.moundState("horde_wall", 7.0);
const ms12 = sim.moundState("horde_wall", 12.0);
const ms15 = sim.moundState("horde_wall", 15.0);

let maxClimbY = 0, sawBase = 0, sawClimb = 0, sawTop = 0, sawFallPostBlast = 0;
for (let i = 0; i < sim.count; i++) {
  let b = false, c = false, top = false;
  for (let t = 0; t <= DURATION; t += 0.2) {
    const ev = sim.evalMember(i, t);
    if (ev.y > maxClimbY) maxClimbY = ev.y;
    if (ev.state === CS_PILE_BASE) b = true;
    if (ev.state === CS_CLAMBER) c = true;
    if (ev.state === CS_TOP_REACH) top = true;
    if (t > 14.1 && t < 15.5 && (ev.state === CS_FALL || ev.state === CS_DEAD)) sawFallPostBlast++;
  }
  if (b) sawBase++;
  if (c) sawClimb++;
  if (top) sawTop++;
}

const refA = sim.evalMember(12, 9.5);
sim.evalMember(12, 16.0);
sim.evalMember(12, 1.0);
const refB = sim.evalMember(12, 9.5);
const seekDelta = Math.abs(refA.x - refB.x) + Math.abs(refA.y - refB.y) + Math.abs(refA.z - refB.z) + Math.abs(refA.slopePitch - refB.slopePitch);

console.log(`[CROWD MOUND DEMO] Wrote ${OUT}`);
console.log(`  Members: ${sim.count} · Bake time: ${bakeMs.toFixed(1)} ms (for ${DURATION}s @ 10Hz)`);
console.log(`  Mound peak: t=2.5s ${ms2.peakHeight.toFixed(2)}m · t=7.0s ${ms7.peakHeight.toFixed(2)}m · t=12.0s ${ms12.peakHeight.toFixed(2)}m · t=15.0s (post-blast) ${ms15.peakHeight.toFixed(2)}m`);
console.log(`  Stats: maxY=${maxClimbY.toFixed(2)}m · baseEver=${sawBase} · clamberEver=${sawClimb} · topReachEver=${sawTop} · postBlastDrops=${sawFallPostBlast} · seekDelta=${seekDelta}`);

if (ms12.peakHeight < 2.0 || ms15.peakHeight >= ms12.peakHeight * 0.5 || sawBase === 0 || sawClimb === 0 || sawTop === 0 || seekDelta !== 0) {
  console.error("[CROWD MOUND DEMO] ASSERTION FAILED");
  process.exit(1);
}
