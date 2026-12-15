import assert from "node:assert/strict";
import test from "node:test";
import { installRigAssets } from "../../headless-rig.mjs";
import { HAND_SHAPE_ASSETS, CLAW_SHAPE_ASSETS } from "../../../../channel/h3/engine/assets.js";
import { clipCatalog, clipNames, getClip } from "../../../../channel/h3/engine/clips/index.js";
import { clipTag, sampleClip } from "../../../../channel/h3/engine/motion.js";
import { applyTrackResult, compileTrack, evalTrack } from "../../../../channel/h3/engine/motion-track.js";
import { dimsFromFig } from "../../../../channel/h3/engine/motion-ik.js";
import { handPerformance } from "../../../../channel/h3/engine/hand-performance.js";
import { createFigure3 } from "../../../../channel/h3/engine/rig3.js";

// Raw clip compatibility only. Attachment IK, partners, live turns and support
// depend on scene data and have their own integration tests.
const catalog = clipCatalog();
const sides = ["L", "R"];
const root = { x: 0, y: 0, z: 0, yaw: 0 };
const figure = (groupedHands, zombie = false) =>
  createFigure3({ zombie }, { cinematic: true, groupedHands });

let restore;
test.before(async () => {
  restore = await installRigAssets(["fist", "claw", ...Object.values(HAND_SHAPE_ASSETS), ...Object.values(CLAW_SHAPE_ASSETS)]);
});
test.after(() => restore?.());

function phases(clip) {
  const points = new Set([0, .25, .5, .75, .99999]);
  if (Array.isArray(clip.hands)) {
    for (const [u] of clip.hands) {
      if (u > 0) points.add(u - Math.min(.00001, u));
      points.add(u);
    }
  }
  return [...points].sort((a, b) => a-b);
}

function sample(fig, entry, u) {
  const clip = getClip(entry.name);
  const hands = fig.isZombie && entry.shared ? "claw" : clipTag(clip.hands, u);
  applyTrackResult(fig, { root, pose: sampleClip(clip, u) });
  fig.setHands(hands ?? undefined);
  const shapes = fig.getHands();
  const signature = [];
  for (const side of sides) {
    const label = entry.name + "@" + u + "/" + side;
    const request = typeof hands === "string" ? hands : hands?.[side];
    const expected = fig.isZombie && ["spread", "flat"].includes(request) ? "reach"
      : fig.isZombie && request === "grip" ? "claw" : request;
    if (expected) assert.equal(shapes[side], expected, label);
    const joint = fig["hand"+side], shape = fig.handShape(side, shapes[side]);
    joint.updateWorldMatrix(true, true);
    assert.ok(Math.abs(joint.quaternion.lengthSq() - 1) < 1e-6, label);
    assert.ok(shape?.visible && shape.parent.visible, label);
    assert.equal(shape.parent.children.filter(n => n.visible).length, 1, label);
    assert.ok(shape.matrixWorld.elements.every(Number.isFinite), label);
    assert.ok(shape.matrixWorld.determinant() * (side === "L" ? 1 : -1) > 0, label);
    signature.push(shapes[side], ...shape.matrixWorld.elements);
  }
  return signature;
}

test("every registered H3 clip keeps its hand tags and both wrists valid on Rig D, including reverse seeks", t => {
  assert.deepEqual(catalog.map(c => c.name), clipNames());
  const living = figure(true), dead = figure(true, true);
  const count = { catalog: catalog.length, livingOnly: 0, zombieOnly: 0, shared: 0, sampledPoses: 0, reverseSeeks: 0 };
  for (const entry of catalog) {
    count[entry.shared ? "shared" : entry.zombie ? "zombieOnly" : "livingOnly"]++;
    const points = phases(getClip(entry.name));
    for (const fig of entry.shared ? [living, dead] : [entry.zombie ? dead : living]) {
      const first = sample(fig, entry, points[0]);
      for (const u of points.slice(1)) sample(fig, entry, u);
      assert.deepEqual(sample(fig, entry, points[0]), first, entry.name);
      count.sampledPoses += points.length;
      count.reverseSeeks++;
    }
  }
  t.diagnostic(JSON.stringify(count));
});

function geometryCost(fig, shape) {
  let meshes = 0, triangles = 0;
  const hand = fig.handShape("L", shape);
  hand.traverse(node => {
    if (!node.isMesh) return;
    meshes++;
    triangles += (node.geometry.index?.count ?? node.geometry.attributes.position.count) / 3;
  });
  assert.ok(meshes > 0 && triangles > 0, shape);
  return { meshes, triangles };
}

// Informative benchmark only. No stopwatch threshold in CI. Replay the same
// living tags, with no clip sampling, drawing, scene IK or asset-loading cost.
test("compare visible hand geometry and warmed pose selection on the same catalog", t => {
  const rigs = { classic: figure(false), grouped: figure(true) };
  const tags = catalog.filter(c => !c.zombie).flatMap(({ name }) => {
    const clip = getClip(name);
    return phases(clip).map(u => clipTag(clip.hands, u) ?? undefined);
  });
  const stats = {};
  for (const [key, fig] of Object.entries(rigs)) {
    const geometry = Object.fromEntries(["fist", ...Object.keys(HAND_SHAPE_ASSETS)].map(shape => [shape, geometryCost(fig, shape)]));
    stats[key] = { geometry, roundsMs: [] };
  }
  for (let i = 0; i < 12; i++) {
    for (const key of i % 2 ? ["classic", "grouped"] : ["grouped", "classic"]) {
      const fig = rigs[key];
      const start = performance.now();
      for (const hands of tags) fig.setHands(hands);
      const elapsed = performance.now() - start;
      if (i >= 3) stats[key].roundsMs.push(elapsed);
    }
  }
  for (const model of Object.values(stats)) {
    const sorted = model.roundsMs.toSorted((a,b) => a-b);
    model.medianUsPerActor = sorted[Math.floor(sorted.length / 2)] * 1000 / tags.length;
  }
  t.diagnostic(JSON.stringify({ pairedHandChangesPerRound: tags.length, ...stats }));
});

async function ensemble(groupedHands) {
  const clips = ["stand_relaxed", "walk", "sit_upright"];
  const figures = new Map(clips.map(id => [id, figure(groupedHands)]));
  const motionTracks = new Map(clips.map(id => [id, compileTrack({segs:[{clip:id, t0:0}]},
    {dims:dimsFromFig(figures.get(id)), duration:2, seed:2})]));
  const scene = {ik:[{actor:"walk", side:"L", t0:.25, t1:1}]};
  const mix = groupedHands && await handPerformance({scene, figures, motionTracks, castById:new Map()});
  // Motion is identical in both runs. Leave its sampling cost outside the timer.
  const frames = Array.from({length:48}, (_, i) => clips.map(id =>
    [figures.get(id), evalTrack(motionTracks.get(id), i/24)]));
  function show(i) {
    for (const [fig, frame] of frames[i]) {
      applyTrackResult(fig, frame);
      fig.setHands(frame.hands ?? undefined);
    }
    if (mix) {
      mix(i / 24);
      mix.finish(i / 24);
      mix.present(i / 24);
      mix.audit.inspect(i / 24);
    }
  }
  return {show, figures, frames:frames.length};
}

test("combined passes restore an occupied wrist on seek and leave the opposite hand free", async t => {
  const classic = await ensemble(false), grouped = await ensemble(true);
  const walk = grouped.figures.get("walk");
  grouped.show(12);
  const held = walk.getHands();
  assert.notEqual(held.L, "cup");
  assert.equal(held.R, "cup");
  assert.deepEqual(grouped.figures.get("sit_upright").getHands(), {L:"rest", R:"rest"});
  grouped.show(32);
  assert.deepEqual(walk.getHands(), {L:"cup", R:"cup"});
  grouped.show(12);
  assert.deepEqual(walk.getHands(), held);
  const timings = {classic:[], grouped:[]};
  for (let k = 0; k < 12; k++) {
    for (const rig of k % 2 ? [classic, grouped] : [grouped, classic]) {
      const start = performance.now();
      for (let i = 0; i < rig.frames; i++) rig.show(i);
      const usPerFrame = 1000 * (performance.now() - start) / rig.frames;
      if (k >= 3) timings[rig === classic ? "classic" : "grouped"].push(usPerFrame);
    }
  }
  const median = a => a.toSorted((x,y) => x-y)[Math.floor(a.length / 2)];
  t.diagnostic(JSON.stringify({ actors:[...grouped.figures.keys()], framesPerRound:grouped.frames,
    medianUsPerFrame:{ classic:median(timings.classic), grouped:median(timings.grouped) }, timings }));
});
