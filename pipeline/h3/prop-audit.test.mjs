import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { Vector3, Quaternion, Box3 } from "../../channel/h3/vendor/three.module.js";
import { makeToonGradient } from "../../channel/h3/engine/materials.js";
import { useRigAssets } from "./joint-fixture.mjs";
import { makeReviewScene } from "../../channel/h3/viewer/prop-scene.js";
import { checkPropFrame, handOwners } from "../../channel/h3/engine/prop-audit.js";
import { HANDHELD } from "../../channel/h3/engine/prop-catalog.js";

useRigAssets(["fist", "hand_grip", "hand_trigger", "hand_cup", "hand_flat", "hand_pinch", "hoodie", "hood", "trousers"]);
const base = new URL("../../channel/atlas/kit/", import.meta.url);
const palette = JSON.parse(await readFile(new URL("palette.json", base)));
const items = ["pistol", "carbine", "bat", "axe", "knife", "hammer", "baton", "riot_shield", "crate", ...Object.keys(HANDHELD)];

test("P5 • detects contact, intersection, overlap, wrist and time discontinuities", () => {
  const zero = new Vector3();
  const contact = {
    palm: zero,
    anchor: new Vector3(0.1, 0, 0),
    side: "L",
    wrist: new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), 2),
    settled: true,
  };
  const frame = {
    contacts: [contact],
    hulls: [new Box3(zero, new Vector3(1, 1, 1))],
    probes: [{ point: zero, zone: "arm", radius: 0.02 }],
    center: zero,
    previous: { time: 1, center: new Vector3(1, 0, 0) },
    time: 1.04,
    owners: ["R", "R"],
  };
  assert.deepEqual(checkPropFrame(frame), ["wristL", "gapL", "arm", "jump", "conflict"]);
  assert.deepEqual(checkPropFrame({ ...frame, contacts: [], probes: [], time: 0, owners: [] }), []);
});

test("P5 • real Rig D catalogue, repeated sampling restores hand contacts", async (t) => {
  for (const item of items) {
    const kit = { palette, LIB: { [item]: await import(new URL("models/" + item + ".mjs", base)) } };
    const config = { item, hand: item === "riot_shield" ? "L" : "R", stance: "ready", outfit: "survivor", base: "idle_alert" };
    const review = makeReviewScene(config, { toonGrad: makeToonGradient() }, kit);
    const a = review.sample(1.65);
    review.sample(2.75, true);
    const b = review.sample(1.65);
    const point = (p) => p.palm.toArray();
    assert.ok(
      a.points.every((p, i) => p.palm.distanceTo(b.points[i].palm) < 1e-8),
      item,
    );
    assert.ok(a.points.flatMap(point).every(Number.isFinite), item);
    assert.ok(!a.flags.some((f) => ["invalid", "head", "gapR", "gapL"].includes(f)), item + ": " + a.flags);
    if (a.flags.length) t.diagnostic(item + " · " + a.flags.join(", "));
  }
});

test("P5 • one owner per active arm, including released layers", () => {
  const layer = (side) => ({
    mask: { ["wrist" + side]: 1 },
    segs: [
      { t0: 1, fade: 0.1, clip: {} },
      { t0: 2, fade: 0.1, clip: null },
    ],
  });
  const layers = [layer("L"), layer("R"), layer("R")];
  assert.deepEqual(handOwners(layers, 0), []);
  assert.deepEqual(handOwners(layers, 1.5), ["L", "R", "R"]);
  assert.deepEqual(handOwners(layers, 2.1), []);
});

test("P5 • four bases × 17 models, fixed samples and transitions at 24 fps", async () => {
  const shared = { toonGrad: makeToonGradient() };
  const times = [0, 0.55, 1.5, 1.69, 1.9, 2.8, 3.42, 4.3, 4.5, 4.7, 5.9];
  const issues = [];
  for (const item of items) {
    const kit = { palette, LIB: { [item]: await import(new URL("models/" + item + ".mjs", base)) } };
    const hand = item === "riot_shield" ? "L" : "R";
    for (const base of ["idle_alert", "walk", "run", "sit_chair"])
      for (const stance of ["ready", "cycle"]) {
        const review = makeReviewScene({ item, hand, base, stance, outfit: "survivor" }, shared, kit);
        const samples = stance === "ready" ? times : Array.from({ length: 145 }, (_, i) => i / 24);
        for (const time of samples) {
          const { flags } = review.sample(time);
          if (flags.length && issues.length < 12) issues.push({ item, base, stance, time, flags });
        }
      }
  }
  assert.deepEqual(issues, []);
});
