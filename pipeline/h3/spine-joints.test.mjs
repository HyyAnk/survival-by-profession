import test from "node:test";
import assert from "node:assert/strict";
import { Euler, Matrix4, Quaternion, Vector3 } from "../../channel/h3/vendor/three.module.js";
import { createFigure3 } from "../../channel/h3/engine/rig3.js";
import { dimsFromFig, fkPose } from "../../channel/h3/engine/motion-ik.js";
import { applyTrackResult, restQPose } from "../../channel/h3/engine/motion-track.js";
import { useRigAssets } from "./joint-fixture.mjs";

useRigAssets(["tee", "trousers"]);

function ring(fig, color, height, joint) {
  let mesh;
  fig.root.traverse(o => { if (o.isSkinnedMesh && o.material.color.getHex() === color) mesh = o; });
  assert.ok(mesh);
  const indices = [], pos = mesh.geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    if (Math.abs(pos.getY(i) - height) < 0.009 && Math.abs(pos.getX(i)) < 0.055) indices.push(i);
  }
  assert.ok(indices.length > 5, String(indices.length));
  return () => {
    const local = new Matrix4().copy(joint.matrixWorld).invert().multiply(mesh.matrixWorld);
    return indices.map(i => mesh.getVertexPosition(i, new Vector3()).applyMatrix4(local));
  };
}

for (const zombie of [false, true]) {
  const figure = () => createFigure3({ shirt: "#326489", body: "#252f42", trousers: "#465272",
    build: "regular", zombie }, { cinematic: true });

  test(`shirt retains its cross section and the neck shares a turn, zombie=${zombie}`, t => {
    const fig = figure();
    const waist = ring(fig, 0x326489, 0.885, fig.lowerSpine);
    const shirt = ring(fig, 0x326489, 1.135, fig.upperChest);
    const neck = ring(fig, 0x252f42, 1.468, fig.neck);
    const turn = a => {
      fig.head.rotation.y = a;
      fig.lowerSpine.rotation.y = a;
      fig.upperChest.rotation.y = a;
      fig.root.updateMatrixWorld(true);
      return { neck: neck(), shirt: shirt(), waist: waist() };
    };
    const rest = turn(0), bent = turn(1.2);
    const radius = v => Math.hypot(v.x, v.z);
    const minimum = Math.min(...bent.shirt.map((v, i) => radius(v) / radius(rest.shirt[i])));
    const waistMin = Math.min(...bent.waist.map((v, i) => radius(v) / radius(rest.waist[i])));
    const angles = bent.neck.map((v, i) => {
      const u = rest.neck[i];
      return Math.atan2(u.z * v.x - u.x * v.z, u.x * v.x + u.z * v.z);
    });
    t.diagnostic(`min radius chest ${minimum.toFixed(3)}, waist ${waistMin.toFixed(3)}, neck turn ${Math.min(...angles).toFixed(3)}–${Math.max(...angles).toFixed(3)} rad`);
    assert.ok(minimum > 0.92);
    assert.ok(waistMin > 0.86);
    assert.ok(angles.every(a => a > 0.22 && a < 0.42));
    const a = turn(Math.PI - 0.001), b = turn(Math.PI + 0.001);
    for (const region of ["shirt", "neck", "waist"]) {
      assert.ok(a[region].every((v, i) => v.distanceTo(b[region][i]) < 0.001));
    }
    assert.deepEqual(turn(1.2), bent);
    assert.deepEqual(turn(0), rest);
  });

  test(`bent and tilted rig matches the solved gaze and contacts, zombie=${zombie}`, () => {
    const fig = figure(), dims = dimsFromFig(fig), pose = restQPose();
    pose.pos.pelvisPos.set(0, 0.89, 0);
    pose.q.lowSpineRot.setFromEuler(new Euler(0.49, 0.32, 0.06));
    pose.q.upChestRot.setFromEuler(new Euler(0.51, 0.52, 0.1));
    pose.q.headRot.setFromEuler(new Euler(0.64, 1.17, 0.23));
    const expected = fkPose(pose, dims);
    applyTrackResult(fig, { pose, root: { x: 0, yaw: 0, z: 0 } });
    fig.root.updateMatrixWorld(true);
    for (const [joint, key] of [[fig.head, "headP"], [fig.handL, "haLP"], [fig.handR, "haRP"],
      [fig.ankleL, "anLP"], [fig.ankleR, "anRP"]]) {
      const p = fig.root.worldToLocal(joint.getWorldPosition(new Vector3()));
      assert.ok(p.distanceTo(expected[key]) < 1e-6, key);
    }
    assert.ok(fig.head.getWorldQuaternion(new Quaternion()).angleTo(expected.headQ) < 1e-6);
  });
}
