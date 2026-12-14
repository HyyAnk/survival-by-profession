import assert from "node:assert/strict";
import test from "node:test";
import { buildModel, meshBySlotN } from "../../../channel/atlas/kit/kit.mjs";
import * as tower from "../../../channel/atlas/kit/models/office_tower.mjs";
import { dressRoof, roofFixtures } from "../../../channel/h3/engine/city-rooftop.js";
import { patchArchitecture } from "../../../channel/h3/engine/city-glazing.js";
import { MeshToonMaterial, ShaderLib } from "../../../channel/h3/vendor/three.module.js";

test("roof equipment respects deck and landing pad bounds, stays within 240 triangles per tower", () => {
  let dressed = 0;
  for (let seed = 1; seed <= 30; ++seed) {
    const r = buildModel(tower, { ...tower.meta.defaults, seed }, 1);
    const deck = r.parts.find(p => p.name === "roof deck");
    const fixtures = roofFixtures(r.parts, seed);
    if (r.parts.some(p => p.name === "helipad")) assert.equal(fixtures.length, 0);
    if (!fixtures.length) continue;
    dressed++;
    const slots = meshBySlotN(r), initial = r.tris;
    dressRoof(r, seed, slots);
    assert.ok(r.tris - initial <= 240);
    for (const [key,x,y,z,w,,d] of fixtures) {
      assert.ok(Math.abs(x - deck.at[0]) + w/2 < deck.size[0]/2);
      assert.ok(Math.abs(z - deck.at[2]) + d/2 < deck.size[2]/2);
      assert.ok(y > deck.at[1]);
      assert.equal(slots[key].pos.length, slots[key].nrm.length);
    }
  }
  assert.ok(dressed > 5);
});

test("pane and roof use separate shader keys and screen filtered patterns", () => {
  const keys = [true,false].map(roof => {
    const mat = new MeshToonMaterial(), sh = {...ShaderLib.toon};
    patchArchitecture(mat, roof);
    mat.onBeforeCompile(sh);
    assert.match(sh.fragmentShader, /fwidth/);
    assert.match(sh.vertexShader, /vCityPane =/);
    return mat.customProgramCacheKey();
  });
  assert.notEqual(...keys);
});
