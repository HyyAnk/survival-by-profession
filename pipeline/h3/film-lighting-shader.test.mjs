import { test } from "node:test";
import assert from "node:assert/strict";
import * as THREE from "../../channel/h3/vendor/three.module.js";
import { resolveFilmLook } from "../../channel/h3/engine/film-look.js";
import { createOutlineComposer } from "../../channel/h3/engine/renderer.js";
import { skyTimeline } from "../../channel/h3/engine/sky.js";

// Capture what the real composer submits, including the matrix refresh normally done by WebGLRenderer.
function mount(t, { lightingV2, blackout, mode, intensity = 2, sky } = {}) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(55, 16 / 9, 0.1, 100);
  camera.position.y = 1.5;
  const lamp = new THREE.PointLight(0xffc98a, intensity, 8);
  lamp.position.set(0, 3.2, -4);
  scene.add(lamp);
  const hemi = new THREE.HemisphereLight(0x778899, 0x324253, 0.2);
  if (sky) scene.add(hemi);
  const preset = sky ? "outdoorNight" : "interiorNight";
  const film = resolveFilmLook({ lighting: { preset, blackout }, look: { mode, lightingV2 }, sky });
  const draws = [];
  let target;
  const renderer = {
    shadowMap: { autoUpdate: true }, autoClear: true,
    setRenderTarget(rt) { target = rt; },
    clear() {},
    render(root, view) {
      root.updateMatrixWorld();
      view.updateMatrixWorld();
      draws.push({ target, material: root === scene ? root.overrideMaterial : root.children[0].material });
    },
  };
  const composer = createOutlineComposer(renderer, scene, camera, { film });
  t.after(() => composer.dispose());
  function frame() {
    draws.length = 0;
    composer.prepareDepth();
    composer.render();
    return draws.at(-1).material;
  }
  return { frame, draws, camera, lamp, hemi, setSky: composer.setSky };
}

test("Film lighting shares the normal, depth and HDR targets and does not add a pass", t => {
  const { frame, draws } = mount(t);
  const { uniforms } = frame();
  assert.equal(draws.length, 3);
  const [normal, color, post] = draws;
  assert.ok(normal.material.isMeshNormalMaterial);
  assert.equal(normal.target.depthTexture, uniforms.tDepth.value);
  assert.equal(normal.target.texture, uniforms.tNormal.value);
  assert.equal(color.target.texture, uniforms.tColor.value);
  assert.equal(color.target.texture.type, THREE.HalfFloatType);
  assert.equal(post.target, null);
  assert.deepEqual(uniforms.uResolution.value.toArray(), [1920, 1080]);
});

test("only enabled lighting with a live source reaches the composite shader", t => {
  for (const [options, bounce, shafts] of [
    [{}, true, true],
    [{ lightingV2: { bounce: false } }, false, true],
    [{ lightingV2: { shafts: false } }, true, false],
    [{ lightingV2: false }, false, false],
    [{ blackout: true }, false, false],
    [{ intensity: 0 }, false, false],
    [{ mode: "ink" }, false, false],
  ]) {
    const { fragmentShader, uniforms } = mount(t, options).frame();
    const name = JSON.stringify(options);
    // A declaration alone would leave an enabled effect disconnected from the colour pass.
    assert.equal(fragmentShader.match(/\bfilmBounce\s*\(/g)?.length ?? 0, bounce ? 2 : 0, name);
    assert.equal(fragmentShader.match(/\bfilmScatter\s*\(/g)?.length ?? 0, shafts ? 2 : 0, name);
    assert.equal("uBounceFlux" in uniforms, bounce, name);
    assert.equal("uShaftFlux" in uniforms, shafts, name);
    assert.equal("uFilm" in uniforms, options.mode !== "ink", name);
  }
});

function sample(frame) {
  const { uniforms: u } = frame();
  return {
    patch: u.uBouncePatch.value[0].toArray(),
    bounce: u.uBounceFlux.value[0].toArray().slice(0, 3),
    source: u.uShaftSource.value.toArray(),
    shafts: u.uShaftFlux.value.toArray(),
    down: u.uShaftDown.value.toArray(),
  };
}

test("lamp positions track the current view and reverse seeks restore the same lighting", t => {
  const { frame, camera, lamp } = mount(t);
  const start = sample(frame);
  assert.ok(start.bounce[0] > start.bounce[2] && start.bounce[2] > 0);
  assert.ok(start.shafts[0] > start.shafts[2] && start.shafts[2] > 0);
  camera.position.x = 1;
  const moved = sample(frame);
  assert.equal(moved.patch[0], start.patch[0] - 1);
  assert.equal(moved.source[0], start.source[0] - 1);
  camera.rotation.x = 0.3;
  assert.notDeepEqual(sample(frame).down, start.down);
  camera.rotation.x = 0;
  camera.position.x = 0;
  lamp.intensity = 0;
  const dark = sample(frame);
  assert.deepEqual(dark.bounce, [0, 0, 0]);
  assert.deepEqual(dark.shafts, [0, 0, 0]);
  lamp.intensity = 2;
  lamp.visible = false;
  const hidden = sample(frame);
  assert.deepEqual(hidden.bounce, [0, 0, 0]);
  assert.deepEqual(hidden.shafts, [0, 0, 0]);
  lamp.visible = true;
  assert.deepEqual(sample(frame), start);
});

test("rain lights the air and ground independently and clears on reverse seek", t => {
  const sky = { keys: [{ t: 0, time: "night", weather: "clear" }, { t: 1, time: "night", weather: "rain" }] };
  const at = skyTimeline(sky);
  const { frame, setSky, hemi } = mount(t, { sky });
  function light(state) {
    setSky(state);
    const { uniforms: u } = frame();
    return { ground: u.uGroundFlux.value.toArray(), shafts: u.uShaftFlux.value.toArray() };
  }
  const dry = light(at(0));
  const rain = light(at(1));
  assert.deepEqual(dry.shafts, [0, 0, 0]);
  assert.ok(rain.shafts[0] > 0 && rain.ground[0] > dry.ground[0]);
  assert.deepEqual(light({ ...at(0), wet: 1 }), { ground: rain.ground, shafts: dry.shafts });
  hemi.visible = false;
  assert.deepEqual(light(at(1)), { ground: [0, 0, 0], shafts: rain.shafts });
  hemi.visible = true;
  assert.deepEqual(light(at(0)), dry);
});
