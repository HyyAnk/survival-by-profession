import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "../../channel/h3/vendor/three.module.js";
import { createCutter, lensFov } from "../../channel/h3/engine/cutaway.js";
import { buildSet } from "./compile/set.mjs";

const shot = (p, room = "hall") => ({ pos0: p, pos1: p, cut: { room } });
const front = shot([-2.6, 2.7, 9.2]);
const hall = { box: [[-7, 0, -2], [7, 3.2, 2]] };

// The real PlaneGeometry orientation and UVs used by the floor and ceiling
// prefab builders. No WebGL or browser is required to check the resulting rays.
function stage(shots, opts = {}, extra = []) {
  const scene = new THREE.Scene();
  const prefabs = [
    { type: "floor_plane", id: "floor", pos: [0, 0, 0], size: [14, 4] },
    { type: "ceiling_plane", id: "ceiling", pos: [0, 3.23, 0], size: [14, 4] },
    ...extra,
  ];
  const world = { outdoor: false, lighting: { preset: "interiorNight" }, rooms: { hall, lobby: hall }, prefabs, ...opts };
  const instances = prefabs.map((sp) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(...sp.size), new THREE.MeshBasicMaterial());
    mesh.rotation.x = (sp.type === "floor_plane" ? -1 : 1) * Math.PI / 2;
    mesh.position.set(...sp.pos);
    scene.add(mesh);
    return { mesh, objects: [mesh] };
  });
  const cutter = createCutter(world, shots, instances);
  return (index) => {
    cutter.apply(index);
    scene.updateMatrixWorld(true);
    return scene.children.slice(prefabs.length).filter((mesh) => mesh.visible);
  };
}

test("floor and ceiling meet the lens on each face, preserving UV phase and scale", () => {
  for (const p of [[0, 2.7, 9.2], [0, 1.6, -10], [10, 1.6, 0], [-10, 1.6, 0]]) {
    const strips = stage([shot(p)])(0);
    assert.equal(strips.length, 2);
    const origin = new THREE.Vector3(...p);
    for (const dir of [-1, 1]) {
      const ray = new THREE.Raycaster(origin, new THREE.Vector3(0, dir, 0));
      const hits = ray.intersectObjects(strips);
      assert.equal(hits.length, 1);
      const { uv, object } = hits[0];
      assert.equal(object.castShadow, false);
      assert.ok(Math.abs(uv.x - (0.5 + p[0] / 14)) < 1e-6);
      assert.ok(Math.abs(uv.y - (0.5 + dir * p[2] / 4)) < 1e-6);
    }
  }
});

test("gym 1s composition has continuous interior coverage across both 16:9 frame edges", () => {
  const strips = stage([front])(0);
  const camera = new THREE.PerspectiveCamera(lensFov("normal"), 16 / 9, 0.08, 65);
  camera.position.set(...front.pos0);
  camera.lookAt(-3, 1.2, 0);
  camera.updateMatrixWorld();
  const ray = new THREE.Raycaster();
  for (const y of [-1, 1]) {
    for (let i = 0; i <= 100; i++) {
      ray.setFromCamera(new THREE.Vector2(i / 50 - 1, y), camera);
      assert.ok(ray.intersectObjects(strips).length > 0);
    }
  }
});

test("seeking restores the same strips and preserves inside, overhead, corner and plan views", () => {
  const seek = stage([
    front, { pos0: [0, 1, 0] }, shot([0, 6, 8]), shot([10, 2, 8]), shot([0, 2, 8], ["hall", "lobby"]),
    { ...front, cut: { room: "hall", extendSet: false } }, shot([0, 1.5, 0]), shot([0, 2.7, 9.2], ["hall"]),
  ]);
  const original = seek(0);
  assert.equal(original.length, 2);
  for (const i of [4, 2, 3, 1, 6, 5]) assert.equal(seek(i).length, 0);
  assert.equal(seek(7)[0], original[0]);
  assert.equal(seek(0)[1], original[1]);
});

test("legacy, explicit opt-outs, adjacent planes and deliberately hidden surfaces are respected", () => {
  for (const settings of [{ outdoor: true }, { look: { extendSet: false } }, { look: { mode: "legacy" } }]) {
    assert.equal(stage([front], settings)(0).length, 0);
  }
  const covered = { ...front, cut: { room: "hall", hide: ["ceiling"] } };
  const neighbour = { type: "floor_plane", pos: [0, 0, 4], size: [14, 4] };
  assert.equal(stage([covered], {}, [neighbour])(0).length, 0);
});

test("only an automatic open front gets a one-sided reverse-angle backing", () => {
  const back = { id: "wall_hall_back", type: "wall_box", pos: [0, 1.615, -2.11], size: [14, 3.2, 0.22] };
  const reverse = shot([0, 1.6, 0]);
  const seek = stage([reverse, front, shot([0, 6, 0])], { rooms: { hall: { ...hall, studioFront: true } } }, [back]);
  const [panel] = seek(0);
  const ray = (z, dz) => new THREE.Raycaster(new THREE.Vector3(1, 1.5, z), new THREE.Vector3(0, 0, dz));
  assert.ok(ray(0, 1).intersectObject(panel).length);
  assert.equal(ray(6, -1).intersectObject(panel).length, 0);
  assert.ok(!seek(1).includes(panel));
  assert.equal(seek(2).length, 0);
  assert.equal(seek(0)[0], panel);
  for (const openSide of [undefined, "front"]) {
    const layout = { category: "metro_station", outdoor: false, doors: [], marks: [],
      zones: [{ id: "hall", kind: "corridor", size: [14, 4], at: [0, 0], openSide }] };
    const { world } = buildSet(layout);
    assert.equal(!!world.rooms.hall.studioFront, openSide == null);
  }
});
