import test from "node:test";
import assert from "node:assert/strict";
import { Box3, Vector3 } from "../../channel/h3/vendor/three.module.js";
import { createFigure3 } from "../../channel/h3/engine/rig3.js";
import { loadShoe } from "./foot-fixture.mjs";

const parts = await loadShoe();
test.before(() => {
  const ctx = new Proxy({}, { get: () => () => ({ addColorStop() {} }) });
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
});
test.after(() => { delete globalThis.document; });

for (const cfg of [{ build: "lean" }, { build: "compact" }, { zombie: true }, { zombie: true, crowdMesh: true }]) {
  test(`shoe rim follows the shin, toe and sole follow the foot ${JSON.stringify(cfg)}`, () => {
    const fig = createFigure3({ ...cfg, body: "#ff0066", trousers: "#415064" }, { cinematic: true });
    fig.root.updateMatrixWorld(true);
    let body;
    fig.root.traverse(o => {
      if (o.isSkinnedMesh && o.material.color.getHex() === 0xff0066) body = o;
    });
    assert.ok(body);
    const ankleHeight = fig.ankleL.getWorldPosition(new Vector3()).y;
    const soleHeight = ankleHeight - 0.034 * fig.root.scale.y;
    const bodyBottom = new Box3().setFromObject(body, true).min.y;
    assert.ok(bodyBottom > soleHeight + 0.003, "shin visible through the sole");
    assert.ok(bodyBottom < ankleHeight, "shin does not reach the ankle");
    fig.root.rotation.y = 1.4;
    fig.root.position.set(7, 2, -1);
    for (const ankle of [fig.ankleL, fig.ankleR]) {
      const [sole, upper] = ankle.children[0].children;
      assert.equal(sole.geometry, parts.sole);
      assert.equal(!!upper.isSkinnedMesh, true);
      assert.equal(!!parts.upper.attributes.skinWeight, false);
      const p = upper.geometry.attributes.position;
      assert.equal(p.count < parts.upper.attributes.position.count, !!cfg.crowdMesh);
      ankle.parent.rotation.x = 1.1;
      for (const angle of [-1.3, 0, 0.8, 1.4]) {
        ankle.rotation.x = angle;
        fig.root.updateMatrixWorld(true);
        const rim = new Box3();
        for (let i = 0; i < p.count; i++) {
          if (p.getY(i) < 0.083 && p.getZ(i) < 0.1) continue;
          const v = upper.getVertexPosition(i, new Vector3());
          if (p.getZ(i) >= 0.1) {
            assert.ok(v.distanceTo(new Vector3().fromBufferAttribute(p, i)) < 1e-6);
          } else rim.expandByPoint(v.applyQuaternion(ankle.quaternion));
        }
        assert.ok(!rim.isEmpty());
        const c = rim.getCenter(new Vector3());
        assert.ok(Math.hypot(c.x, c.z) <= 0.005, JSON.stringify(c));
      }
    }
  });
}
