import test from "node:test";
import assert from "node:assert/strict";
import { Matrix4, Vector3 } from "../../channel/h3/vendor/three.module.js";
import { createFigure3 } from "../../channel/h3/engine/rig3.js";
import { useRigAssets } from "./joint-fixture.mjs";

useRigAssets(["trousers", "shoe", "tee"]);

function points(mesh, joint, indices) {
  const m = new Matrix4().copy(joint.matrixWorld).invert().multiply(mesh.matrixWorld);
  return indices.map(i => mesh.getVertexPosition(i, new Vector3()).applyMatrix4(m));
}

function bands(mesh, hip, knee, sign) {
  const cap = [], waist = [];
  const pos = mesh.geometry.attributes.position;
  const local = new Matrix4().copy(knee.matrixWorld).invert().multiply(mesh.matrixWorld);
  const v = new Vector3();
  for (let i = 0; i < pos.count; i++) {
    mesh.getVertexPosition(i, v).applyMatrix4(local);
    if (Math.abs(v.y) < 0.009 && v.z > 0.035 && v.length() < 0.09) cap.push(i);
    if (pos.getX(i) * sign > 0.115 && pos.getY(i) > 0.92 && Math.abs(pos.getZ(i)) < 0.04) waist.push(i);
  }
  assert.ok(cap.length > 2 && waist.length > 2);
  return { cap, waist, radii: points(mesh, knee, cap).map(v => v.length()), rest: points(mesh, hip.parent, waist) };
}

const maxStep = (a, b) => Math.max(...a.map((v, i) => v.distanceTo(b[i])));

for (const zombie of [false, true]) {
  test(`trousers retain kneecap volume and the waistband stays attached, zombie=${zombie}`, t => {
    const fig = createFigure3({ shirt: "#459abe", trousers: "#313f50", build: "regular", zombie }, { cinematic: true });
    let mesh;
    fig.root.traverse(o => { if (o.isSkinnedMesh && o.material.color.getHex() === 0x313f50) mesh = o; });
    assert.ok(mesh);
    for (const [side, sign] of [["L", 1], ["R", -1]]) {
      const hip = fig["hip" + side], knee = fig["knee" + side], ankle = fig["ankle" + side];
      const pose = (lift, bend) => {
        hip.rotation.x = -lift;
        knee.rotation.x = bend;
        fig.root.updateMatrixWorld(true);
      };
      pose(0, 0);
      const { cap, waist, radii, rest } = bands(mesh, hip, knee, sign);
      const sample = () => points(mesh, fig.pelvis, waist);
      pose(1.97, 2.44);
      const ankleWorld = ankle.matrixWorld.clone();
      const ratios = points(mesh, knee, cap).map((v, i) => v.length() / radii[i]);
      const travel = maxStep(rest, sample());
      const flexed = sample();
      pose(Math.PI - 0.001, 2);
      const past = sample();
      pose(Math.PI + 0.001, 2);
      const jump = maxStep(past, sample());
      t.diagnostic(`${side} min radius ${Math.min(...ratios).toFixed(3)}, waist travel ${travel.toFixed(4)} m, step ${jump.toFixed(5)} m`);
      assert.ok(Math.min(...ratios) > 0.8 && Math.max(...ratios) < 1.03);
      assert.ok(travel < 0.058);
      assert.ok(jump < 0.001);
      pose(1.97, 2.44);
      assert.deepEqual(ankle.matrixWorld, ankleWorld);
      assert.deepEqual(sample(), flexed);
      pose(0, 0);
      assert.deepEqual(sample(), rest);
    }
  });
}
