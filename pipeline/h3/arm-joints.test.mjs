import test from "node:test";
import assert from "node:assert/strict";
import { useRigAssets } from "./joint-fixture.mjs";
import { Matrix4, Quaternion, Vector3 } from "../../channel/h3/vendor/three.module.js";
import { cuffRotation, relaxWrists, shoulderGirdle } from "../../channel/h3/engine/arm-joints.js";
import { APOSE } from "../../channel/h3/engine/skinmesh.js";
import { createFigure3 } from "../../channel/h3/engine/rig3.js";

const bend = a => new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), a);
const twist = a => new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), a);
const cuff = q => cuffRotation(q, new Quaternion());

test("clavicle follows reach without twisting, preserves the bind pose and returns to neutral", () => {
  for (const side of [1, -1]) {
    const solve = shoulderGirdle(side * APOSE.shZ);
    const result = q => {
      const rotation = new Quaternion(), offset = new Vector3();
      solve(q, rotation, offset);
      return { rotation, offset };
    };
    const bind = new Quaternion().setFromAxisAngle(new Vector3(0, 0, side), APOSE.shZ);
    const rest = result(bend(0));
    assert.ok(rest.offset.length() < 1e-9);
    assert.ok(rest.rotation.angleTo(bind.clone().invert().slerp(bend(0), 0.5)) < 1e-6);
    assert.ok(result(bind).rotation.angleTo(bend(0)) < 1e-6);
    assert.ok(result(bind).offset.length() < 1e-9);
    const reach = result(bend(-Math.PI / 2));
    assert.ok(reach.offset.z > 0.01 && reach.offset.y > 0);
    const rolled = result(bend(-Math.PI / 2).multiply(twist(Math.PI)));
    assert.ok(rolled.rotation.angleTo(reach.rotation) < 1e-6);
    assert.ok(rolled.offset.distanceTo(reach.offset) < 1e-9);
    assert.deepEqual(result(bend(0)), rest);
  }
});

test("cuff follows half the bend independently of axial twist and quaternion sign", () => {
  for (const angle of [0, 1.3, Math.PI, 4.8]) {
    const q = bend(1.1).multiply(twist(angle));
    assert.ok(cuff(q).angleTo(bend(0.55)) < 1e-6);
    assert.ok(cuff(twist(angle)).angleTo(bend(0)) < 1e-6);
    assert.ok(cuff(bend(Math.PI - 1e-6).multiply(twist(angle))).angleTo(bend(0)) < 1e-6);
  }
});

test("free wrists retain the palm twist, while grips and planted hands retain the full pose", () => {
  for (const zombie of [false, true]) {
    const q = bend(2.1).multiply(twist(1.2));
    const pose = { q: { wristL: q, wristR: q } };
    relaxWrists(pose, { L: "grip", R: "open" }, {}, zombie);
    const expected = zombie ? 1.42 : 1.22;
    assert.ok(pose.q.wristR.angleTo(bend(expected).multiply(twist(1.2))) < 0.001);
    assert.equal(pose.q.wristL, q);
    relaxWrists(pose, "open", { handL: true }, zombie);
    assert.ok(pose.q.wristL.angleTo(bend(2.1).multiply(twist(1.2))) < 1e-6);
  }
});

useRigAssets(["hand", "fist", "claw", "shirtlong", "tee", "claw_reach"]);

function collarBand(mesh, sign) {
  const pos = mesh.geometry.attributes.position;
  const indices = [];
  for (let i = 0; i < pos.count; i++) {
    const x = sign * pos.getX(i);
    if (x > 0.074 && x < 0.131 && pos.getY(i) > 1.375 && Math.abs(pos.getZ(i)) < 0.025) indices.push(i);
  }
  assert.ok(indices.length > 2);
  return indices.map(i => mesh.getVertexPosition(i, new Vector3()).applyMatrix4(mesh.matrixWorld));
}

for (const zombie of [false, true]) {
  test(`collar skin stays supported across overhead reach and returns on seek, zombie=${zombie}`, t => {
    const fig = createFigure3({ shirt: "#526374", sleeves: "long", build: "regular", zombie }, { cinematic: true });
    let mesh;
    fig.root.traverse(o => { if (o.isSkinnedMesh && o.material.color.getHex() === 0x526374) mesh = o; });
    assert.ok(mesh);
    for (const [side, sign] of [["L", 1], ["R", -1]]) {
      const shoulder = fig["shoulder" + side], hand = fig["hand" + side];
      const sample = angle => {
        shoulder.rotation.z = angle * sign;
        fig.root.updateMatrixWorld(true);
        const fromArm = new Vector3(0, -0.54, 0).applyMatrix4(shoulder.matrixWorld);
        assert.ok(fromArm.distanceTo(hand.getWorldPosition(new Vector3())) < 1e-6);
        return collarBand(mesh, sign);
      };
      const rest = sample(0), high = sample(2.63);
      const drop = Math.max(...high.map((v, i) => rest[i].y - v.y));
      const a = sample(Math.PI - 0.001), b = sample(Math.PI + 0.001);
      const jump = Math.max(...a.map((v, i) => v.distanceTo(b[i])));
      t.diagnostic(`${side} maximum collar drop ${(drop * 1000).toFixed(2)} mm, overhead step ${(jump * 1000).toFixed(3)} mm`);
      assert.ok(drop < 0.025);
      assert.ok(jump < 0.001);
      assert.deepEqual(sample(0), rest);
    }
  });
}

function elbowSection(mesh, elbow) {
  const local = new Matrix4().copy(elbow.matrixWorld).invert().multiply(mesh.matrixWorld);
  const ring = [];
  const v = new Vector3();
  let end = 0;
  for (let i = 0; i < mesh.geometry.attributes.position.count; i++) {
    mesh.getVertexPosition(i, v).applyMatrix4(local);
    if (Math.abs(v.y) < 0.009 && v.z < -0.025 && v.length() < 0.09) ring.push([i, v.length()]);
    if (v.y > -0.32 && Math.hypot(v.x, v.z) < 0.04) end = Math.max(end, -v.y);
  }
  return { ring, end };
}

for (const zombie of [false, true]) for (const sleeves of ["short", "long"]) {
  test(`folded elbows retain volume on both sides, zombie=${zombie} sleeves=${sleeves}`, t => {
    const fig = createFigure3({ body: "#252f42", shirt: "#526374", build: "regular", sleeves, zombie }, { cinematic: true });
    let mesh;
    fig.root.traverse(o => {
      if (o.isSkinnedMesh && o.material.color.getHex() === (sleeves === "long" ? 0x526374 : 0x252f42)) mesh = o;
    });
    assert.ok(mesh);
    for (const side of ["L", "R"]) {
      const elbow = fig["elbow" + side], hand = fig["hand" + side];
      fig["shoulder" + side].rotation.z = side === "L" ? 0.9 : -0.9;
      fig.root.updateMatrixWorld(true);
      const { ring, end } = elbowSection(mesh, elbow);
      assert.ok(ring.length, side);
      if (sleeves === "short") assert.ok(end > -hand.position.y && end < -hand.position.y + 0.025, String(end));
      elbow.rotation.x = -2.42;
      hand.rotation.x = 1.13;
      fig.root.updateMatrixWorld(true);
      const local = new Matrix4().copy(elbow.matrixWorld).invert().multiply(mesh.matrixWorld);
      const ratios = ring.map(([i, radius]) => mesh.getVertexPosition(i, new Vector3()).applyMatrix4(local).length() / radius);
      const min = Math.min(...ratios);
      t.diagnostic(`${side} min radius ${(100 * min).toFixed(1)}%, n=${ring.length}`);
      assert.ok(min > 0.82);
      elbow.rotation.x = hand.rotation.x = 0;
      fig.root.updateMatrixWorld(true);
      assert.deepEqual(elbowSection(mesh, elbow).ring, ring);
    }
  });
}
