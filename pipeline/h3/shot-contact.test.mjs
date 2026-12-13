import test from "node:test";
import assert from "node:assert/strict";
import { useRigAssets } from "./joint-fixture.mjs";
import { createFigure3 } from "../../channel/h3/engine/rig3.js";
import { bindShotContact, shotCues } from "../../channel/h3/engine/shot-contact.js";
import { Scene, Vector3 } from "../../channel/h3/vendor/three.module.js";
import { createImpactMarks, scuffGeometry } from "../../channel/h3/engine/impact-marks.js";
import { createFxSystem } from "../../channel/h3/engine/fx.js";

const shot = { t: 1, actor: "a", muzzle: [0, 1.4, 4], target: [0, 1, 0] };
const contact = { kind: "fall", cause: "shot", t: 1.03, actor: "z", from: { actor: "a" }, zone: "head" };

test("legacy XYZ stages bind only a unique contact, without mutating source data", () => {
  const cues = (contacts, shots = [shot]) => shotCues({ shots, contacts });
  const [e] = cues([contact]);
  assert.equal(e.on, "z");
  assert.equal(e.impactT, 1.03);
  assert.equal(e.zone, "head");
  assert.equal(cues([{ ...contact, from: { actor: "b" } }])[0].on, undefined);
  assert.equal(cues([contact, { ...contact, actor: "other" }])[0].on, undefined);
  assert.equal(cues([contact], [shot, shot])[1].on, undefined);
  assert.deepEqual(cues([])[0].target.toArray(), shot.target);
  assert.equal(shot.on, undefined);
});

useRigAssets(["hand", "fist", "claw", "shirtlong", "tee", "claw_reach"]);

test("ten stable scuff silhouettes have a recessed centre and transparent edges", () => {
  const forms = new Set();
  for (let i = 0; i < 10; i++) {
    const { position, color, normal } = scuffGeometry("cloth", i).attributes;
    forms.add(position.array.join(","));
    assert.ok(position.getZ(0) < position.getZ(30));
    assert.equal(color.getW(color.count-1), 0);
    assert.ok(normal.getZ(0) > .9);
    assert.deepEqual(position.array, scuffGeometry("cloth", i).attributes.position.array);
  }
  assert.equal(forms.size, 10);
});

test("scuffs accumulate, follow deformed cloth, hide with it and rewind", () => {
  const fig = createFigure3({ zombie: true, shirt: "#675845" }, { cinematic: true });
  const events = shotCues({ shots: [1, 2].map(t => ({ ...shot, t, zone: "torso", on: "z" })) });
  for (const ev of events) bindShotContact(ev, fig);
  const marks = [];
  const apply = createImpactMarks(new Scene(), events, marks);
  apply(1.5);
  assert.deepEqual(marks.map(m => m.visible), [true, false]);
  const first = marks[0].position.clone();
  const { mesh, face, weights } = events[0].surface;
  assert.ok(mesh.isSkinnedMesh);
  fig.upperChest.rotation.x = .7;
  fig.root.rotation.z = 1.3;
  apply(2.5);
  assert.ok(marks.every(m => m.visible));
  assert.ok(marks[0].renderOrder < marks[1].renderOrder);
  assert.ok(marks[0].material.isMeshLambertMaterial);
  assert.notEqual(marks[0].material.color.getHex(), 0xffffff);
  assert.equal(marks[0].material.depthWrite, false);
  const p = new Vector3();
  for (const [i,w] of [[face.a, weights.x], [face.b, weights.y], [face.c, weights.z]]) {
    p.addScaledVector(mesh.getVertexPosition(i, new Vector3()), w);
  }
  assert.ok(p.applyMatrix4(mesh.matrixWorld).distanceTo(marks[0].position) < .0013);
  assert.ok(marks[0].position.distanceTo(first) > .3);
  mesh.visible = false;
  apply(2.6);
  assert.ok(marks.every(m => !m.visible));
  mesh.visible = true;
  fig.upperChest.rotation.x = fig.root.rotation.z = 0;
  apply(.5);
  assert.ok(marks.every(m => !m.visible));
  apply(1.5);
  assert.ok(first.distanceTo(marks[0].position) < 1e-6);
  const scene = new Scene();
  const fx = createFxSystem(scene, []);
  fig.root.position.x = .4;
  apply(1.02);
  fx.update(1.02, { shotEvents: events });
  assert.ok(scene.getObjectByName("contact flecks").position.equals(marks[0].position));
  const streak = scene.children.find(m => m.visible && m.geometry?.type === "CylinderGeometry" && m.scale.y > .1);
  assert.ok(streak.localToWorld(new Vector3(0, .5, 0)).distanceTo(marks[0].position) < 1e-5);
  apply(.4);
  assert.equal(events[0].surface.point, null);
});

test("contact lands on a posed rig D surface even when authored XYZ is stale", () => {
  const fig = createFigure3({ zombie: true, shirt: "#675845", build: "regular" }, { cinematic: true });
  fig.root.position.x = 1.2;
  fig.root.rotation.y = .35;
  for (const zone of ["head", "shoulder", "torso", "belly", "arm", "leg"]) {
    const [ev] = shotCues({ shots: [{ ...shot, zone, on: "z", side: "L" }] });
    bindShotContact(ev, fig);
    assert.ok(ev.surface, zone);
    const { mesh, face, weights } = ev.surface;
    const pos = new Vector3();
    for (const [i,w] of [[face.a, weights.x], [face.b, weights.y], [face.c, weights.z]]) {
      pos.addScaledVector(mesh.getVertexPosition(i, new Vector3()), w);
    }
    assert.ok(pos.applyMatrix4(mesh.matrixWorld).distanceTo(ev.target) < 1e-5, zone);
    assert.ok(ev.target.x > .65, zone);
  }
});
