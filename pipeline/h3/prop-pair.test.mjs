import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { Scene, Vector3 } from "../../channel/h3/vendor/three.module.js";
import { makeToonGradient } from "../../channel/h3/engine/materials.js";
import { createFigure3 } from "../../channel/h3/engine/rig3.js";
import { dimsFromFig } from "../../channel/h3/engine/motion-ik.js";
import { compileTrack, applyTrackResult, evalTrack } from "../../channel/h3/engine/motion-track.js";
import { createSceneItems, FIST } from "../../channel/h3/engine/items.js";
import { bodyProbes, checkPropFrame, handOwners, propHull } from "../../channel/h3/engine/prop-audit.js";
import { compileSceneProps } from "./compile/props.mjs";
import { useRigAssets } from "./joint-fixture.mjs";
import "../../channel/h3/engine/clips/index.js";
import { HANDHELD } from "../../channel/h3/engine/prop-catalog.js";
import { makeReviewScene } from "../../channel/h3/viewer/prop-scene.js";
import { PROP_MOODS } from "../../channel/h3/engine/prop-acting.js";

useRigAssets([
  "fist",
  "hand_grip",
  "hand_trigger",
  "hand_cup",
  "hand_flat",
  "hand_pinch",
  "hoodie",
  "hood",
  "trousers",
  "tee",
  "coat",
]);
const baseUrl = new URL("../../channel/atlas/kit/", import.meta.url);
const kit = { palette: JSON.parse(await readFile(new URL("palette.json", baseUrl))), LIB: {} };
for (const id of ["riot_shield", ...Object.keys(HANDHELD)])
  kit.LIB[id] = await import(new URL("models/" + id + ".mjs", baseUrl));
const outfits = {
  survivor: { hoodie: "#526373", cap: "#273744", backpack: "#77563b" },
  uniform: { shirt: "#36566c", vest: "#202e3a", helmet: "#2c3d45" },
  coat: { coat: "#815c46", hair: "crop", hairColor: "#302821" },
};
const bases = ["idle_alert", "walk", "run", "sit_chair"];

test("P6 • the lower edge clears the legs through six performances at 60 fps", () => {
  const shared = { toonGrad: makeToonGradient() };
  for (const mood of PROP_MOODS)
    for (const variant of ["clear", "round"])
      for (const base of bases) {
        const config = {
          item: "riot_shield",
          hand: "L",
          right: "radio",
          outfit: "survivor",
          stance: "cycle",
          mood,
          variant,
          base,
        };
        const review = makeReviewScene(config, shared, kit);
        for (let f = 0; f <= 360; f++) {
          const { flags } = review.sample(f / 60);
          assert.deepEqual(flags, [], [mood, variant, base, f].join("/"));
        }
      }
});

function compiled({ variant, right, stance, base, outfit }, shared) {
  const motion = { segs: [{ clip: base, t0: 0, treadmill: true }] };
  const hands = {
    L: "riot_shield",
    R: right,
    variants: { L: variant },
    stances: { L: stance === "cycle" ? "carry" : stance, R: "carry" },
  };
  const lines =
    stance === "cycle"
      ? [
          { a: 1.35, b: 2, text: "raises the shield" },
          { a: 4.15, b: 5, text: "lowers the shield" },
        ]
      : [];
  const sceneSpec = compileSceneProps({
    people: [{ id: "you", hands }],
    props: [],
    L: lines,
    D: 6,
    subjectOf: (_, people) => people[0],
    tr: new Map([["you", motion]]),
  });
  const fig = createFigure3({ ...outfits[outfit], trousers: "#263440", shoes: "#392e2a" }, shared);
  const scene = new Scene();
  scene.add(fig.root);
  const items = createSceneItems({
    sceneSpec,
    scene,
    itemKit: kit,
    figures: new Map([["you", fig]]),
    toonGrad: shared.toonGrad,
  });
  assert.equal(items.entries.length, right ? 2 : 1);
  assert.equal(items.entries.find((e) => e.spec.id === "riot_shield").item.params.variant, variant);
  const track = compileTrack(motion, { dims: dimsFromFig(fig), duration: 6, seed: 1.3 });
  const previous = new Map();
  return (time) => {
    const result = evalTrack(track, time);
    applyTrackResult(fig, result);
    fig.setHands(result.hands);
    scene.updateMatrixWorld(true);
    items.update(time);
    items.applyTwoHandAndHands(time, new Map(), new Map());
    scene.updateMatrixWorld(true);
    const shapes = fig.getHands();
    assert.equal(shapes.L, "grip");
    if (right) assert.equal(shapes.R, right === "keys" ? "pinch" : "grip");
    const owners = handOwners(track.layers, time);
    const contacts = {};
    for (const entry of items.entries) {
      const { hand: side } = entry.active;
      const joint = fig["hand" + side];
      const other = side === "L" ? "R" : "L";
      const probes = bodyProbes(fig, right && fig["hand" + other].localToWorld(new Vector3(...FIST[other])));
      const palm = joint.localToWorld(new Vector3(...FIST[side]));
      const anchor = entry.item.anchorNodes[side === "L" ? "grip_l" : "grip_r"].getWorldPosition(new Vector3());
      const hulls = [];
      entry.wrapper.traverseVisible((o) => {
        if (o.isMesh) hulls.push(propHull(o));
      });
      const center = entry.wrapper.getWorldPosition(new Vector3());
      const flags = checkPropFrame({
        contacts: [{ palm, anchor, side, wrist: joint.quaternion, settled: true }],
        hulls,
        probes,
        center,
        time,
        owners,
        previous: previous.get(side),
      });
      previous.set(side, { center, time });
      assert.ok(palm.distanceTo(anchor) < 1e-6, entry.spec.id + " @ " + time);
      contacts[side] = { palm, anchor, flags };
    }
    return { contacts, owners, expr: result.expr, chest: result.pose.q.upChestRot };
  };
}

for (const stance of ["carry", "ready", "cycle"])
  test("P6 • compiled shield " + stance + " with independent hand contacts", (t) => {
    const shared = { toonGrad: makeToonGradient() };
    const issues = {};
    let frames = 0;
    for (const variant of ["clear", "round"])
      for (const right of [null, ...Object.keys(HANDHELD)])
        for (const base of bases)
          for (const outfit of Object.keys(outfits)) {
            const config = { variant, right, stance, base, outfit };
            const sample = compiled(config, shared);
            const mark = sample(1.75);
            for (let f = 0; f <= 144; f++) {
              const { contacts, owners } = sample(f / 24);
              frames++;
              for (const [side, { flags }] of Object.entries(contacts)) {
                if (f === 0 && !owners.includes(side)) flags.push("missing");
                for (const flag of flags) {
                  const key = [variant, right || "solo", side, flag].join("/");
                  const issue = (issues[key] ??= { count: 0, first: { base, outfit, f } });
                  issue.count++;
                }
              }
            }
            const replay = sample(1.75);
            for (const [side, contact] of Object.entries(mark.contacts)) {
              assert.ok(replay.contacts[side].palm.distanceTo(contact.palm) < 1e-8, JSON.stringify(config));
              assert.deepEqual(replay.contacts[side].flags, contact.flags);
            }
          }
    t.diagnostic(frames + " frames");
    assert.deepEqual(issues, {});
  });

test("P6 • Viewer and narrated clips agree on both hands through fades and reverse seeks", () => {
  const shared = { toonGrad: makeToonGradient() };
  for (const variant of ["clear", "round"])
    for (const right of Object.keys(HANDHELD)) {
      const config = { variant, right, stance: "cycle", base: "run", outfit: "survivor" };
      const sample = compiled(config, shared);
      const solo = compiled({ ...config, right: null }, shared);
      const review = makeReviewScene({ ...config, hand: "L", item: "riot_shield" }, shared, kit);
      for (const time of [0, 1.5, 1.63, 1.76, 1.95, 2.2, 4.3, 4.43, 4.6, 4.75, 5.7, 1.78, 0]) {
        const actual = sample(time),
          reference = solo(time);
        assert.equal(actual.expr, reference.expr);
        assert.ok(actual.chest.angleTo(reference.chest) < 1e-6);
        assert.ok(actual.contacts.L.palm.distanceTo(reference.contacts.L.palm) < 1e-7);
        review.sample(time, true);
        const { points, flags } = review.sample(time);
        assert.deepEqual(flags, []);
        assert.deepEqual(
          points.map((p) => p.side),
          ["L", "R"],
        );
        for (const { side, palm, anchor } of points) {
          assert.ok(palm.distanceTo(actual.contacts[side].palm) < 1e-7);
          assert.ok(anchor.distanceTo(actual.contacts[side].anchor) < 1e-7);
        }
      }
    }
});
