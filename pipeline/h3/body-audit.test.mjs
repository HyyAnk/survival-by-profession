import assert from "node:assert/strict";
import test from "node:test";
import { createFigure3 } from "../../channel/h3/engine/rig3.js";
import { dimsFromFig } from "../../channel/h3/engine/motion-ik.js";
import { evalTrack } from "../../channel/h3/engine/motion-track.js";
import { getClip } from "../../channel/h3/engine/motion.js";
import { bodyAudit, skinProbes } from "./body-audit.mjs";
import { preview } from "./foot-library.mjs";
import { useRigAssets } from "./joint-fixture.mjs";

useRigAssets(["trousers", "shoe", "tee", "hand", "claw", "fist"]);

function fixture(zombie = false) {
  const fig = createFigure3({ zombie, shirt: "#34648a", trousers: "#313f50", build: "regular", seed: 2 },
    { cinematic: true });
  const dims = dimsFromFig(fig), probes = skinProbes(fig);
  const track = preview(getClip(zombie ? "z_shamble" : "run"), dims);
  return { fig, probes, audit: bodyAudit(fig, dims, probes), frame: t => evalTrack(track, t) };
}

for (const zombie of [false, true]) {
  test(`body audit matches rendered joints, zombie=${zombie}`, () => {
    const { audit, frame, probes } = fixture(zombie);
    for (let f = 0; f < 10; f++) audit.sample(f / 60, frame(f / 60));
    assert.equal(probes.length, 13);
    assert.equal(audit.result.samples, 10);
    assert.deepEqual(audit.result.flags, []);
    assert.ok(audit.result.peaks.helperDeg.value > 0);
  });
}

test("detects drift after solving and an otherwise stationary helper flipping", () => {
  const { audit, frame, fig, probes } = fixture();
  const res = frame(0);
  audit.sample(0, res);
  fig.handR.position.z += 0.012;
  const bone = probes.find(p => p.driver === "elbowL").helper;
  bone.updateMatrix = function () {
    this.rotation.y += 1;
    this.matrix.compose(this.position, this.quaternion, this.scale);
  };
  audit.sample(1 / 60, res);
  assert.deepEqual(audit.result.flags, ["fkMm", "helperDeg"]);
  assert.equal(audit.result.peaks.fkMm.joint, "handR");
  assert.equal(audit.result.peaks.helperDeg.joint, "elbowL");
});

test("rejects unbound helpers and non-finite poses", () => {
  assert.throws(() => skinProbes({ root: { traverse() {} } }), /Unbound helper/);
  const { audit, frame } = fixture(true);
  const res = frame(0);
  res.pose.n.elL = NaN;
  assert.throws(() => audit.sample(0, res), /Invalid fk/);
});
