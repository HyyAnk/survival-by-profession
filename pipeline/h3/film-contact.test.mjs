import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "../../channel/h3/vendor/three.module.js";
import {
  NCAP, NTEX, contactStrengthFor, createContactShadow, createInstancedContactShadow, setContactStrength,
} from "../../channel/h3/engine/contact-shadow.js";

// Use actual Three transforms, including a vertical shin and a lifted foot.
function pose() {
  const fig = { root: new THREE.Group() };
  function joint(key, x, y) {
    const node = new THREE.Group();
    node.position.set(x, y, 0);
    fig.root.add(node);
    fig[key] = node;
  }
  for (const [side, x] of [["L", -0.14], ["R", 0.14]]) {
    joint("ankle" + side, x, 0.034);
    joint("knee" + side, x, 0.48);
    joint("hip" + side, x, 0.95);
    joint("shoulder" + side, x, 1.4);
    joint("elbow" + side, x, 1.15);
    joint("hand" + side, x, 0.95);
  }
  joint("pelvis", 0, 0.95);
  joint("upperChest", 0, 1.25);
  joint("head", 0, 1.62);
  fig.root.updateMatrixWorld(true);
  return fig;
}

test("Film contact follows one lighting policy for rig and crowd, including disabled and legacy draws", t => {
  t.after(() => setContactStrength(0.6));
  const scene = new THREE.Scene(), fig = pose();
  const meshes = [createContactShadow(fig), createInstancedContactShadow(scene, 1).mesh];
  const renderer = { shadowMap: { enabled: true } };
  const sun = new THREE.DirectionalLight(0xffffff, 2);
  sun.castShadow = true;
  const daylight = contactStrengthFor([sun], renderer);
  sun.visible = false;
  assert.ok(daylight < contactStrengthFor([sun], renderer));
  for (const mesh of meshes) {
    const uniforms = mesh.material.uniforms;
    setContactStrength(contactStrengthFor([], renderer, false), true);
    mesh.onBeforeRender(renderer, scene);
    assert.equal(mesh.geometry.drawRange.count, 0);
    setContactStrength(contactStrengthFor([], renderer, { strength: 0.37 }), true);
    mesh.onBeforeRender(renderer, scene);
    assert.equal(mesh.geometry.drawRange.count, Infinity);
    assert.equal(uniforms.uSoftContact.value, true);
    assert.equal(uniforms.uStrength.value, 0.37);
    assert.equal(mesh.material.depthWrite, false);
    scene.overrideMaterial = new THREE.MeshNormalMaterial();
    mesh.onBeforeRender(renderer, scene);
    assert.equal(mesh.geometry.drawRange.count, 0);
    scene.overrideMaterial = null;
    setContactStrength(daylight);
    mesh.onBeforeRender(renderer, scene);
    assert.equal(mesh.geometry.drawRange.count, Infinity);
    assert.equal(uniforms.uSoftContact.value, false);
    assert.equal(uniforms.uStrength.value, daylight);
  }
});

test("a lifted foot releases the stance strip and reverse seek restores identical rig and instanced inputs", t => {
  setContactStrength(0.95, true);
  t.after(() => setContactStrength(0.6));
  const scene = new THREE.Scene(), fig = pose();
  const shadow = createContactShadow(fig);
  const crowd = createInstancedContactShadow(scene, 2);
  function sample(lift) {
    fig.ankleL.position.y = 0.034 + lift;
    fig.root.updateMatrixWorld(true);
    shadow.onBeforeRender(null, scene);
    const rig = shadow.material.uniforms.uCap.value.flatMap(v => v.toArray());
    crowd.begin();
    crowd.add(fig, fig.root.matrixWorld, 1);
    crowd.end();
    const rows = crowd.mesh.material.uniforms.uCaps.value.image.data;
    assert.equal(crowd.mesh.count, 1);
    assert.deepEqual(rig, [...rows.slice(0, NTEX * 4)]);
    assert.ok(rig.every(Number.isFinite));
    return rig;
  }
  const planted = sample(0), half = sample(0.06), raised = sample(0.21);
  const weight = (NCAP - 1) * 8 + 2;
  assert.ok(planted[weight] > half[weight] && half[weight] > 0);
  assert.equal(raised[weight], 0);
  assert.ok(raised[2] > 0.2);
  assert.deepEqual(sample(0), planted);
});
