import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "../../../channel/h3/vendor/three.module.js";
import { cloudUniforms, setClouds } from "../../../channel/h3/engine/land-atmosphere.js";
import { createSky } from "../../../channel/h3/engine/sky.js";

test("atlas cloud motion is seekable and isolated per city", () => {
  const u = cloudUniforms([37, 15]),
    other = cloudUniforms();
  const weather = { wind: [0.6, -0.25], cloud: 0.4, grey: 0.3 };
  const apply = (t) => setClouds(u, t, weather, new THREE.Vector3(0, 1, 0), 1, 0.25);
  apply(12);
  const start = u.uCloudShift.value.toArray();
  apply(35);
  apply(12);
  assert.deepEqual(u.uCloudShift.value.toArray(), start);
  assert.deepEqual(u.uCloudOrigin.value.toArray(), [37000, 15000]);
  assert.deepEqual(other.uCloudShift.value.toArray(), [0, 0]);
});

test("sky and ground share projected weather, short sight and night limits", () => {
  const scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera();
  scene.fog = new THREE.Fog(0, 1200, 22000);
  const uniforms = cloudUniforms([37, 15]),
    group = new THREE.Group();
  group.position.set(100, 0, 50);
  const sky = createSky({
    scene,
    camera,
    city: { terrain: {}, group, terrainShade: { uniforms }, materials: new Map(), glow: new Map() },
    excludeFromOutline: [],
    spec: {
      time: 12,
      weather: "clear",
      ground: false,
      keys: [
        { t: 0, time: 12, weather: "clear" },
        { t: 12, time: 23, weather: "fog" },
      ],
    },
  });
  sky.update(0, camera);
  const dome = scene.getObjectByName("sky:dome").material.uniforms;
  assert.deepEqual(dome.uCloudEye.value.toArray(), [-100, 0, -50]);
  assert.ok(uniforms.uCloudState.value.y > 0);
  sky.update(12, camera);
  assert.equal(scene.fog.far, 42);
  assert.equal(uniforms.uCloudState.value.y, 0);
  assert.deepEqual(dome.uCloudShift.value, uniforms.uCloudShift.value);
  sky.update(0, camera);
  assert.equal(scene.fog.far, 22000);
});
