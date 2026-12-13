import { test } from "node:test";
import assert from "node:assert/strict";
import { Group, PerspectiveCamera, PointLight, SpotLight, Vector3 } from "../../channel/h3/vendor/three.module.js";
import { createFilmBounce } from "../../channel/h3/engine/film-bounce.js";

const film = { bounce: true, blackout: false, outdoor: false };
const lamp = () => new PointLight(0xff3824, 1.2, 5.5);

test("no diffuse return in legacy, disabled or unpowered scenes, or from dormant FX", () => {
  for (const policy of [null, { ...film, bounce: false }, { ...film, blackout: true }]) {
    assert.equal(createFilmBounce([lamp()], policy), null);
  }
  assert.equal(createFilmBounce([new SpotLight(), new PointLight(0xffffff, 0)], film), null);
});

test("the lamp follows its parent and camera, and a reverse seek restores the entire return", () => {
  const camera = new PerspectiveCamera();
  const door = new Group();
  const alarm = lamp();
  door.add(alarm);
  door.position.set(2, 1, -5);
  alarm.position.set(0, 2, 0);
  const { uniforms, update } = createFilmBounce([alarm], film);
  update(camera);
  const before = structuredClone(uniforms);
  const [position] = uniforms.uBouncePatch.value;
  const [energy] = uniforms.uBounceFlux.value;
  assert.deepEqual(position.toArray(), [2, 3, -5, 1 / (5.5 ** 2)]);
  assert.ok(energy.x > energy.y && energy.y > energy.z && energy.z > 0);
  camera.rotation.z = Math.PI / 2;
  camera.updateMatrixWorld();
  door.position.x = 4;
  alarm.intensity = 3;
  update(camera);
  assert.ok(new Vector3().copy(position).distanceTo(new Vector3(3, -4, -5)) < 1e-6);
  assert.ok(uniforms.uBounceUp.value.distanceTo(new Vector3(1, 0, 0)) < 1e-6);
  assert.ok(energy.x > before.uBounceFlux.value[0].x);
  camera.rotation.z = 0;
  camera.updateMatrixWorld();
  door.position.x = 2;
  alarm.intensity = 1.2;
  update(camera);
  assert.deepEqual(structuredClone(uniforms), before);
});

test("hidden parent, camera exclusion and zero intensity clear a live source without stale light", () => {
  const camera = new PerspectiveCamera();
  const door = new Group();
  const light = lamp();
  door.add(light);
  const { uniforms, update } = createFilmBounce([light], film);
  const [flux] = uniforms.uBounceFlux.value;
  for (const toggle of [on => door.visible = on, on => light.visible = on,
    on => light.layers.set(on ? 0 : 1), on => light.intensity = on ? 1 : 0]) {
    toggle(true);
    update(camera);
    assert.ok(flux.x > 0);
    toggle(false);
    update(camera);
    assert.deepEqual(flux.toArray(), [0, 0, 0, 0]);
    toggle(true);
  }
});

test("source budget favours coloured practicals and retains fixed slots across flicker", () => {
  const white = Array.from({ length: 8 }, () => new PointLight(0xffffff, 1));
  const alarm = lamp();
  const screen = new PointLight(0x6ec6e8, 4, 6.5);
  const desk = new PointLight(0xffc98a, 1.5, 3.4);
  const lights = [...white, alarm, screen, desk];
  const { uniforms, update } = createFilmBounce(lights, film);
  const camera = new PerspectiveCamera();
  update(camera);
  const values = uniforms.uBounceFlux.value;
  assert.equal(values.length, 4);
  assert.equal(values.filter(v => v.x !== v.z).length, 3);
  assert.deepEqual(lights, [...white, alarm, screen, desk]);
  const original = values.map(v => v.toArray());
  screen.intensity = 0;
  white[7].intensity = 100;
  update(camera);
  assert.deepEqual(values.map(v => v.toArray()), original.map(v => v[2] > v[0] ? [0, 0, 0, 0] : v));
});
