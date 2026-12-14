import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "../../channel/h3/vendor/three.module.js";
import { createWindowSun } from "../../channel/h3/engine/window-sun.js";
import { checkFilmLook } from "../../channel/h3/engine/film-look.js";
import { createCutter } from "../../channel/h3/engine/cutaway.js";
import { buildWorldPrefabs } from "../../channel/h3/engine/prefabs.js";
import { previewVenue } from "../../channel/h3/engine/venue-environment.js";

function room() {
  return {
    lighting: { hour: 12.5, preset: "fluorescent" }, outdoor: false,
    rooms: { hall: { box: [[-4, 0, -4], [4, 3, 4]] } },
    prefabs: [
      { id: "wall", type: "wall_box", size: [8, 3, 0.2], pos: [0, 1.5, 4],
        openings: [{ x: 0, y: 1, w: 2, h: 1.2 }] },
      { id: "pane", type: "window_frame", pos: [0, 1.6, 4], width: 2, height: 1.2,
        on: "wall", wall: "front", rotY: Math.PI, clear: true },
      { id: "ceiling", type: "ceiling_plane", pos: [0, 3, 0], size: [8, 8] },
    ],
  };
}

function mount(world) {
  const scene = new THREE.Scene();
  const key = new THREE.DirectionalLight();
  scene.add(key, key.target);
  const mat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  const { built } = buildWorldPrefabs({
    scene, toonMat: opts => new THREE.MeshToonMaterial(opts),
    darkMetalMat: mat, glassMat: mat, clearGlassMat: mat,
  }, world.prefabs);
  const sun = createWindowSun(world, scene, built, key);
  scene.updateMatrixWorld(true);
  return { scene, sun, key, built };
}

test("the light reaches a pane but not a mullion, lintel, wall or roof", () => {
  const world = room(), original = structuredClone(world);
  const { scene, key } = mount(world);
  const blockers = [];
  scene.traverse(o => { if (o.isMesh && o.castShadow) blockers.push(o); });
  assert.ok(key.castShadow);
  assert.ok(key.shadow.camera.far > key.position.distanceTo(key.target.position));
  const blocked = (x, y) => new THREE.Raycaster(new THREE.Vector3(x, y, 3), new THREE.Vector3(0, 0, 1))
    .intersectObjects(blockers, false).length > 0;
  assert.equal(blocked(0.45, 1.5), false);
  assert.ok(blocked(0, 1.5) && blocked(0.5, 2.21) && blocked(2, 1.5));
  assert.ok(blockers.some(m => m.position.y === 3));
  assert.deepEqual(world, original);
});

test("the sky clock and city yaw drive the sun even during a power cut", () => {
  const world = previewVenue(room(), { hour: 12.5, power: "blackout" });
  world.city = { yaw: Math.PI / 2 };
  const { key, sun } = mount(world);
  assert.ok(key.intensity > 0 && key.position.x > 0);
  assert.equal(sun.skySpec.sun.yaw, 90);
  world.sky.sun = { yaw: 0 };
  assert.ok(mount(world).key.position.z > 0);
  for (const weather of ["overcast", "rain", "storm"]) {
    world.sky.weather = weather;
    assert.equal(mount(world).key.intensity, 0);
  }
});

test("reverse seeking restores the same position, colour and intensity across weather and night", () => {
  const world = room();
  world.sky = { lights: false, keys: [{ t: 0, time: 8 }, { t: 2, time: 15, weather: "rain" },
    { t: 4, time: 22, weather: "clear" }] };
  const { key, sun } = mount(world);
  const frame = t => {
    sun.update(t);
    return [...key.position.toArray(), key.color.getHex(), key.intensity];
  };
  const morning = frame(0);
  assert.ok(morning[0] > 0 && morning.at(-1) > 0);
  assert.ok(frame(2)[0] < 0);
  assert.equal(frame(2).at(-1), 0);
  assert.equal(frame(4).at(-1), 0);
  assert.deepEqual(frame(0), morning);
});

test("boarding and opaque panes block light, clear glass does not", () => {
  const world = room();
  world.prefabs[1].clear = false;
  assert.ok(mount(world).built[1].group.children.at(-1).castShadow);
  world.prefabs[1].clear = true;
  const stage = previewVenue(world, { state: "barricaded" });
  // Floor decals need browser canvas and have no bearing on this geometry check.
  stage.prefabs = stage.prefabs.filter(p => p.id !== 'venue_floor_wear');
  const { built } = mount(stage);
  const boards = built[stage.prefabs.findIndex(p => p.id === "pane_boards")];
  assert.equal(boards.objects[0].children.filter(o => o.castShadow).length, 3);
});

test("a wild wall keeps casting across cuts unless explicitly opened to the sun", () => {
  const world = room();
  const { built } = mount(world);
  const shots = [undefined, false, true].map(shadows => ({
    pos0: [0, 1, 0], pos1: [0, 1, 0], cut: { hide: ["wall", "ceiling"], shadows },
  }));
  const cutter = createCutter(world, shots, built);
  for (const i of [0, 1, 2, 1, 0]) {
    cutter.apply(i);
    for (const obj of [built[0].mesh, built[1].group.children[0], built[2].mesh]) {
      assert.equal(obj.castShadow, i !== 1);
    }
  }
});

test("no window path on legacy night, unmatched frames, underground or disabled stages", () => {
  const world = room();
  assert.ok(checkFilmLook({ ...world, look: { windowSun: "yes" } }).length);
  for (const patch of [{ look: { windowSun: false } }, { underground: true }, { outdoor: true },
    { vessel: {} }, { sky: { sun: { shadow: false } } }, { lighting: { hour: 23 } }]) {
    assert.equal(mount({ ...world, ...patch }).sun, null);
  }
  world.prefabs[0].openings = [];
  assert.equal(mount(world).sun, null);
});
