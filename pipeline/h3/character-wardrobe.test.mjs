import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { Group, MeshStandardMaterial } from "../../channel/h3/vendor/three.module.js";
import { preloadRigAssets, rigAsset } from "../../channel/h3/engine/assets.js";
import { buildHair3, filmHairCap, HAIR_STYLES } from "../../channel/h3/engine/hair3.js";
import { RIG3_VARIANTS } from "../../channel/h3/engine/rig3.js";
import { BEND_TARGETS, skinAssetGeometry, skinGeometry } from "../../channel/h3/engine/skinmesh.js";

const V = RIG3_VARIANTS.d;
const peak = a => a.reduce((m, v) => Math.max(m, Math.abs(v)), 0);

function styleMesh(hair, film) {
  const skull = new Group(), pivot = new Group();
  const material = (color, options) => new MeshStandardMaterial({ color, ...options });
  assert.ok(buildHair3(skull, { hair }, V.headR, material, () => pivot, film));
  return { meshes: skull.children, pivot };
}

test("short cap masses close at the crown and nape and retain the original fringe", () => {
  const cap = { theta: phi => 42 + 8 * Math.sin(phi), bump: phi => 0.012 * Math.cos(phi) };
  for (const name of ["crop", "swept_crop", "bob", "messy_zombie", "curly_bun"]) {
    const film = filmHairCap(cap, name);
    assert.equal(film.theta, cap.theta);
    assert.equal(film.bump(0, 0), cap.bump(0));
    assert.ok(Math.abs(film.bump(Math.PI, 1) - film.bump(-Math.PI, 1)) < 1e-12);
    assert.notEqual(film.bump(0, 1), cap.bump(0));
  }
});

test("hair shells keep the original topology, colour and rest cache across look changes", () => {
  for (const name of Object.keys(HAIR_STYLES)) {
    const old = styleMesh(name, false).meshes;
    const film = styleMesh(name, true).meshes;
    const restored = styleMesh(name, false).meshes;
    assert.equal(old.length, film.length, name);
    assert.equal(old[0].material.color.getHex(), film[0].material.color.getHex(), name);
    const a = old[0].geometry, b = film[0].geometry;
    assert.deepEqual(a.index.array, b.index.array, name);
    assert.deepEqual(a.attributes.position.array, restored[0].geometry.attributes.position.array, name);
    assert.notDeepEqual(a.attributes.normal.array, b.attributes.normal.array, name);
    const delta = b.attributes.position.array.map((v, i) => v - a.attributes.position.array[i]);
    assert.ok(peak(delta) > 0 && peak(delta) < 0.008, name);
  }
});

for (const hair of ["long", "ponytail"]) {
  test(`${hair} after deep bow and tiny neighbouring steps matches a direct seek`, () => {
    const { meshes, pivot } = styleMesh(hair, true);
    const geometry = meshes.at(-1).geometry;
    const sample = angle => {
      pivot.rotation.x = angle;
      pivot.updateMatrix();
      return geometry.attributes.position.array.slice();
    };
    const target = sample(1.16);
    assert.notDeepEqual(sample(0), target);
    assert.notDeepEqual(sample(1.1603), target);
    assert.deepEqual(sample(1.16), target);
  });
}

function checkCloth(base, film) {
  for (const name of ["position", "skinWeight", "skinIndex", "color"]) {
    assert.deepEqual(film.attributes[name]?.array, base.attributes[name]?.array, name);
  }
  assert.ok(film.morphTargetsRelative);
  for (const kind of ["normal", "position"]) {
    const targets = film.morphAttributes[kind];
    assert.equal(targets.length, BEND_TARGETS.length);
    for (const target of targets) assert.ok(target.array.every(Number.isFinite));
    for (const name of ["shoulderL", "shoulderR", "waist"]) {
      const delta = targets[BEND_TARGETS.indexOf(name)].array;
      assert.ok(peak(delta) > 0, name);
      if (kind === "position") assert.ok(peak(delta) < 0.015, name);
    }
  }
  const shoulder = film.morphAttributes.position[BEND_TARGETS.indexOf("shoulderL")];
  const pos = film.attributes.position;
  // Lift the cloth on the arm side below the sleeve socket, without dragging the opposite hem.
  let lift = 0;
  for (let i = 0; i < pos.count; i++) {
    if (pos.getY(i) > 1.19 || pos.getY(i) < 1.10) continue;
    if (pos.getX(i) < -0.11) assert.equal(shoulder.getY(i), 0);
    if (pos.getX(i) > 0.08) lift = Math.max(lift, shoulder.getY(i));
  }
  assert.ok(lift > 0.006);
}

test("torn SDF cloth and outer vest drape while keeping stains, weights and the legacy cache", () => {
  for (const name of ["hoodie", "vest"]) {
    const old = skinGeometry("d", V, name, true);
    const film = skinGeometry("d", V, name, true, null, { cinematic: true });
    assert.equal(skinGeometry("d", V, name, true), old);
    assert.notEqual(old, film);
    checkCloth(old, film);
    if (name === "vest") assert.equal(old.morphAttributes.position, undefined);
  }
});

test("authored tee GLB uses the same drape and retains baked shading", async t => {
  // Supply model bytes from disk through the production loader without a browser or network.
  t.mock.method(globalThis, "fetch", async request => ({
    status: 200, arrayBuffer: async () => new Uint8Array(await readFile(new URL(request.url))).buffer,
  }));
  await preloadRigAssets(["tee"]);
  const source = rigAsset("tee").tee;
  assert.ok(source.attributes.color);
  const old = skinAssetGeometry("d", V, "tee", source);
  const film = skinAssetGeometry("d", V, "tee", source, true);
  assert.equal(skinAssetGeometry("d", V, "tee", source), old);
  assert.notEqual(old, film);
  checkCloth(old, film);
});
