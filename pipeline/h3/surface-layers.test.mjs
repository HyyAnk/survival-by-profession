import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "../../channel/h3/vendor/three.module.js";
import { surfaceState } from "./compile/dressing-age.mjs";
import { surfaceClock, surfaceProfiles } from "../../channel/h3/engine/surface-profile.js";
import { installSurfaceLayers } from "../../channel/h3/engine/surface-layers.js";
import { filmSurface } from "../../channel/h3/engine/film-surfaces.js";
import { checkFilmLook } from "../../channel/h3/engine/film-look.js";

function stage() {
  return {
    look: { mode: "film" },
    rooms: {
      lobby: { box: [[0, 0, 0], [5, 3, 4]] },
      washroom: { box: [[5, 0, 0], [9, 3, 4]] },
      yard: { box: [[5, 0, -4], [9, 3, 0]], outdoor: true },
    },
    components: [{ kind: "basin", room: "washroom", at: [8, 0, 1] }],
    prefabs: [
      { id: "floor_washroom", type: "floor_plane", pos: [7, 0, 2], size: [4, 4], tex: "concreteFloor" },
      { id: "shared", type: "wall_box", pos: [5, 1.5, 2], size: [.2, 3, 4], tex: "plaster" },
      { id: "pane", type: "window_frame", on: "shared", pos: [5, 1.5, 1], height: 1, width: 1.4 },
      { id: "entry", type: "hinged_door", pos: [5, 0, 3], width: .9 },
      { id: "outside", type: "window_frame", pos: [7, 1.5, 0], width: 2 },
    ],
  };
}

test("scene dates control decay without accumulating it on reverse seeks or in the pool", () => {
  const zones = new Map([["a", { kind: "bathroom" }], ["b", { kind: "street", outdoor: true }]]);
  const before = structuredClone(zones);
  const clock = (day, enabled = true) => surfaceClock({ surfaceState: surfaceState(zones, 378, { day, decay: day / 60 }, enabled) });
  const oldest = clock(60);
  assert.equal(oldest.damp, 1);
  assert.equal(clock(0).wear, 0);
  assert.equal(clock(2).damp, 0);
  assert.ok(clock(15).damp > 0 && clock(15).damp < clock(15).wear);
  assert.equal(clock(60, false).wear, 0);
  assert.deepEqual(clock(0).phase, oldest.phase);
  assert.deepEqual(clock(60), oldest);
  assert.deepEqual(surfaceState(zones, 0, null, true).kinds, { a: "bathroom" });
  assert.deepEqual(zones, before);
});

test("gallery presets respect disabled aging and positive episode dates", () => {
  const w = { venueEnvironment: { state: "abandoned" } };
  assert.ok(surfaceClock(w).damp > 0);
  w.surfaceState = { day: 4, decay: .05 };
  assert.equal(surfaceClock(w).wear, .05);
  w.surfaceState = { day: 0, disabled: true };
  assert.equal(surfaceClock(w).wear, 0);
  assert.equal(surfaceClock({}).wear, 0);
});

test("partition faces, sill heights, fixtures and thresholds use stage metres", () => {
  const w = stage(), before = structuredClone(w), profile = surfaceProfiles(w);
  const wall = profile(w.prefabs[1]), floor = profile(w.prefabs[0]);
  assert.deepEqual(wall.face, [1, 1, 0, 0]);
  assert.deepEqual(wall.back, [0, .3, 1, 0]);
  assert.deepEqual(wall.marks, [[5, 1, .7, 1]]);
  assert.deepEqual(floor.marks, [[5, 3, .9, 1]]);
  assert.deepEqual(floor.water, [[8, 1, 1, 1]]);
  assert.deepEqual(w, before);
});

test("only a missing exterior pane admits rain, including next to a yard", () => {
  const w = stage(), water = () => surfaceProfiles(w)(w.prefabs[0]).rain;
  for (let i = 0; i < 4; i++) w.components.push({ kind: "toilet", room: "washroom", at: [6 + i * .5, 0, 2] });
  w.prefabs[2].glass = false;
  w.prefabs[4].clear = false;
  assert.deepEqual(water(), []);
  w.prefabs[4].glass = false;
  assert.deepEqual(water(), [[7, 0, 1.4, 1]]);
  assert.equal(surfaceProfiles(w)(w.prefabs[0]).water.length, 4);
});

test("source budget is deterministic when prefab order changes", () => {
  const w = stage(), floor = w.prefabs[0];
  for (let i = 0; i < 8; i++) w.prefabs.push({ type: "hinged_door", pos: [5.3 + .4 * i, 0, 4] });
  const marks = surfaceProfiles(w)(floor).marks;
  assert.equal(marks.length, 4);
  w.prefabs.reverse();
  assert.deepEqual(surfaceProfiles(w)(floor).marks, marks);
});

test("leave outdoor, unlit, custom textures and opt-out scenes alone", () => {
  const w = stage(), describe = surfaceProfiles(w);
  assert.equal(describe({ ...w.prefabs[0], id: "floor_yard", pos: [7, 0, -2] }), null);
  assert.equal(describe({ ...w.prefabs[1], unlit: true }), null);
  assert.equal(describe({ ...w.prefabs[0], tex: "custom" }), null);
  assert.equal(installSurfaceLayers({ ...w, outdoor: true }, []), null);
  w.look.surfaceLayers = false;
  assert.equal(installSurfaceLayers(w, []), null);
  assert.deepEqual(checkFilmLook(w), []);
  w.look.surfaceLayers = 1;
  assert.match(checkFilmLook(w).join(), /surfaceLayers/);
});

function compile(material) {
  const shader = { ...THREE.ShaderLib.phong, uniforms: {} };
  material.onBeforeCompile(shader);
  return shader;
}

test("real Three materials preserve caps, maps, tint and share a disposable grain sheet", () => {
  const w = stage(), map = new THREE.Texture();
  w.prefabs[4].glass = false;
  const base = new THREE.MeshLambertMaterial({ map, color: 0x837858 });
  const cap = new THREE.MeshBasicMaterial();
  const wall = new THREE.Mesh(undefined, [base, cap, base]);
  const floor = new THREE.Mesh(undefined, filmSurface("floor", {}));
  const glass = new THREE.Mesh(undefined, filmSurface("glass", {}));
  const controller = installSurfaceLayers(w, [{ mesh: floor }, { mesh: wall }, { objects: [glass] }]);
  assert.equal(wall.material[1], cap);
  assert.equal(wall.material[0], wall.material[2]);
  assert.ok(wall.material[0].isMeshPhongMaterial);
  assert.ok(wall.material[0].color.equals(base.color));
  assert.equal(wall.material[0].map, map);
  const { uniforms, fragmentShader } = compile(floor.material);
  assert.match(fragmentShader, /#define H3_TILE/);
  assert.match(fragmentShader, /#define H3_INGRESS/);
  assert.match(compile(glass.material).fragmentShader, /#define H3_GLASS/);
  const grain = uniforms.uGrain.value;
  assert.equal(grain, compile(wall.material[0]).uniforms.uGrain.value);
  assert.equal(grain.image.data.byteLength, 256 * 256 * 4);
  assert.ok(grain.generateMipmaps);
  controller.update({ rain: 2.2 });
  assert.equal(uniforms.uIngress.value, 1);
  controller.update({ rain: 0 });
  assert.equal(uniforms.uIngress.value, 0);
  let disposed = 0;
  grain.addEventListener("dispose", () => disposed++);
  controller.dispose();
  assert.equal(disposed, 1);
});

test("kit furniture with a shared palette only coats the tagged slots", () => {
  const base = new THREE.MeshToonMaterial(), group = new THREE.Group();
  const [wood, steel, fabric] = ["wood", "metal", "cloth"].map(slot => {
    const mesh = new THREE.Mesh(undefined, base);
    mesh.userData.finishSlot = slot;
    group.add(mesh);
    return mesh;
  });
  const w = { prefabs: [{ type: "kit_item", item: "furniture" }] };
  const layers = installSurfaceLayers(w, [{ objects: [group] }]);
  assert.equal(fabric.material, base);
  assert.match(compile(wood.material).fragmentShader, /#define H3_WOOD/);
  assert.match(compile(steel.material).fragmentShader, /#define H3_STEEL/);
  layers.dispose();
});
