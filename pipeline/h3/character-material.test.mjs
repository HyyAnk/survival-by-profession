import assert from "node:assert/strict";
import test from "node:test";
import { Scene, ShaderLib } from "../../channel/h3/vendor/three.module.js";
import { createCrowdRenderer } from "../../channel/h3/engine/crowd.js";
import { cinematicMaterial, classicMaterial } from "../../channel/h3/engine/character-material.js";
import { createFigure3 } from "../../channel/h3/engine/rig3.js";

function compile(material) {
  const { vertexShader, fragmentShader } = ShaderLib.standard;
  const shader = { uniforms: {}, vertexShader, fragmentShader };
  material.onBeforeCompile(shader);
  return shader;
}

test("materials retain authored colours, with separate film responses in a shared shader", () => {
  const cloth = cinematicMaterial("#22304a");
  const skin = cinematicMaterial(0xdcdad5, {}, "skin");
  assert.equal(cloth.color.getHex(), 0x22304a);
  assert.equal(skin.color.getHex(), 0xdcdad5);
  assert.ok(cloth.roughness > skin.roughness);
  assert.equal(cloth.customProgramCacheKey(), skin.customProgramCacheKey());
  assert.notEqual(cloth.customProgramCacheKey(), classicMaterial("#22304a").customProgramCacheKey());
  const a = compile(cloth), b = compile(skin);
  assert.equal(a.fragmentShader, b.fragmentShader);
  assert.notDeepEqual(a.uniforms.uRigSurface.value, b.uniforms.uRigSurface.value);
  assert.match(a.fragmentShader, /reflectedLight\.directDiffuse \/ rigAlbedo/);
  assert.match(a.fragmentShader, /#include <opaque_fragment>/);
  assert.match(a.fragmentShader, /#include <color_fragment>/);
});

test("both looks preserve the skirt depth bias without sharing a program with normal limbs", () => {
  for (const make of [classicMaterial, cinematicMaterial]) {
    const sink = [0.1, 0.16, 0.1];
    const leg = make(0x1a1c20, { sink });
    assert.notEqual(leg.customProgramCacheKey(), make(0x1a1c20).customProgramCacheKey());
    const shader = compile(leg);
    assert.deepEqual(shader.uniforms.uSink.value.toArray(), sink);
    assert.match(shader.vertexShader, /gl_Position.z = sunk.z/);
  }
});

// No WebGL in Node. Supply the face canvas calls only, then inspect real skinned rig materials.
function faceCanvas(t) {
  const previous = globalThis.document;
  const ctx = { createRadialGradient: () => ({ addColorStop() {} }) };
  for (const key of ["beginPath", "closePath", "moveTo", "lineTo", "quadraticCurveTo", "ellipse",
    "fill", "fillRect", "stroke", "clip", "save", "restore", "arc", "drawImage", "clearRect"]) ctx[key] = () => {};
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
  t.after(() => {
    if (previous === undefined) delete globalThis.document;
    else globalThis.document = previous;
  });
}

function surfaces(cfg, shared) {
  const fig = createFigure3(cfg, shared);
  const materials = [];
  fig.root.traverse((mesh) => {
    if (mesh.material?.isMeshStandardMaterial) materials.push(mesh.material);
  });
  return materials;
}

for (const zombie of [false, true]) {
  test(`switching look preserves maps and isolates cached material profiles (zombie=${zombie})`, (t) => {
    faceCanvas(t);
    const cfg = { zombie, shirt: "#22304a", vest: "#1a1c20", hair: "crop", shoes: "#241811" };
    const before = surfaces(cfg, {});
    const after = surfaces(cfg, { cinematic: true });
    const restored = surfaces(cfg, { cinematic: false });
    const signature = (m) => [m.color.getHex(), m.map?.uuid, m.vertexColors, m.side];
    assert.ok(before.length > 5);
    assert.deepEqual(before.map(signature), after.map(signature));
    assert.deepEqual(before.map(signature), restored.map(signature));
    for (const m of after) assert.ok(compile(m).uniforms.uRigSurface);
    for (const m of [...before, ...restored]) assert.equal(compile(m).uniforms.uRigSurface, undefined);
  });
}

test("all crowd distance tiers retain the film response after charring hooks", async (t) => {
  faceCanvas(t);
  const scene = new Scene();
  const crowdSim = { count: 2, members: [{ living: true }, { living: true }], specs: [{ kind: "living", maxNear: 1 }] };
  const group = await createCrowdRenderer({ scene, crowdSim, cinematic: true });
  assert.equal(group.nearPool.length, 1);
  const near = group.nearPool[0].charMats.find((mat) => mat.isMeshStandardMaterial);
  const mid = scene.children.find((mesh) => mesh.userData.crowdUni && mesh.material.isMeshStandardMaterial);
  for (const mat of [near, mid.material, group.instMeshes.torso.material]) {
    const shader = compile(mat);
    assert.ok(shader.uniforms.uRigSurface);
    assert.match(shader.fragmentShader, /diffuseColor\.rgb = mix/);
  }
});
