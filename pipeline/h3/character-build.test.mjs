import test from "node:test";
import assert from "node:assert/strict";
import { characterBuild } from "../../channel/h3/engine/character-build.js";
import { createFigure3 } from "../../channel/h3/engine/rig3.js";
import { rigAssetsFor } from "../../channel/h3/engine/assets.js";
import { restQPose } from "../../channel/h3/engine/motion.js";
import { fkPose, dimsFromFig } from "../../channel/h3/engine/motion-ik.js";
import { Vector3 } from "../../channel/h3/vendor/three.module.js";

test("identities remain constant across wardrobe changes, explicit build wins", () => {
  assert.equal(characterBuild({ shirt: "#abc" }, "sam"), characterBuild({ coat: "#123" }, "sam"));
  assert.equal(characterBuild({ build: "broad" }, "sam"), "broad");
  assert.ok(rigAssetsFor([["sam", {}]]).includes("hand_cup"));
});

test("body shapes share grounded feet, head height and mirrored shoulders", () => {
  const ctx = new Proxy({}, { get: () => () => {} });
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
  try {
    const figures = ["regular","broad","compact","lean"].map(build =>
      createFigure3({ build, shirt: "#abc" }, { cinematic: true }));
    const y = node => node.getWorldPosition(new Vector3()).y;
    assert.equal(new Set(figures.map(f => f.shoulderL.position.x)).size, 4);
    for (const f of figures) {
      assert.equal(f.shoulderL.position.x, -f.shoulderR.position.x);
      assert.ok(Math.abs(y(f.head)-y(figures[0].head))<1e-8);
      assert.ok(Math.abs(y(f.ankleR) - y(figures[0].ankleR)) < 1e-8);
    }
    for (const f of figures) {
      const pose = restQPose();
      pose.pos.pelvisPos.copy(f.pelvis.position);
      f.hipR.rotation.x = -.58;
      pose.q.hipR.copy(f.hipR.quaternion);
      pose.n.kneeR = f.kneeR.rotation.x = 1.1;
      const expected = fkPose(pose, dimsFromFig(f)).anRP;
      const actual = f.root.worldToLocal(f.ankleR.getWorldPosition(new Vector3()));
      assert.ok(actual.distanceTo(expected)<1e-8, f.build);
    }
    assert.equal(createFigure3({ build: "lean" }, {}).build, null);
  } finally { delete globalThis.document; }
});
