import assert from "node:assert/strict";
import test from "node:test";
import { Group, MeshToonMaterial, ShaderLib } from "../../channel/h3/vendor/three.module.js";
import { buildStreets } from "../../channel/h3/engine/city-streets.js";
import { createTerrainShade } from "../../channel/h3/engine/terrain-shade.js";
import { resolveDisaster } from "../../channel/h3/engine/city-disaster.js";
import { patchRoadTraces, streetSurfaces } from "../../channel/h3/engine/city-trace-road.js";

const roads = [{ id: "a", cls: "arterial", w: 18, walk: 2.5, line: [[-60, -30], [60, 30]] }];
function street() {
  const ground = new Group();
  const { group } = buildStreets({
    layout: { roads, size_m: [140, 120] }, colors: { road: "#525457", walk: "#a0a0a0" },
    toon: (color, vertexColors = false) => new MeshToonMaterial({ color, vertexColors }),
    landAt: () => 0, roadY: () => () => 0,
  });
  ground.add(group);
  return { ground, group, ...streetSurfaces(ground) };
}

function shaderOf(mesh) {
  const shader = { ...ShaderLib.toon, uniforms: {} };
  mesh.material.onBeforeCompile(shader);
  return shader;
}

test("road traces follow the carriageway only and compose with terrain shade", () => {
  const { ground, asphalt, pavement, group } = street();
  const shade = createTerrainShade({ height: () => 0, far: { box: [-20, -20, 20, 20], step: 10 }, reach: 20 });
  shade.patch(asphalt.material);
  const original = group.children.map(m => ({ material: m.material, pos: m.geometry.attributes.position.array.slice() }));
  const disaster = resolveDisaster({ day: 30, seed: 10 });
  patchRoadTraces(ground, disaster, "BEL", [0, 0], roads);
  const firstKey = asphalt.material.customProgramCacheKey();
  patchRoadTraces(ground, disaster, "BEL", [0, 0], roads);
  assert.equal(asphalt.material.customProgramCacheKey(), firstKey);
  assert.equal(group.children.length, original.length);
  assert.ok(group.getObjectByName("ground:marks").geometry.attributes.position.count);
  for (const [i, m] of group.children.entries()) {
    assert.equal(m.material, original[i].material);
    assert.deepEqual(m.geometry.attributes.position.array, original[i].pos);
    assert.equal(m.geometry.hasAttribute("traceLane"), m === asphalt);
    if (m !== asphalt) assert.equal(shaderOf(m).uniforms.uRoadTrace, undefined);
  }
  assert.notEqual(asphalt.material, pavement.material);
  const shader = shaderOf(asphalt);
  assert.ok(shader.uniforms.uTsOn && shader.uniforms.uRoadTrace);
  assert.match(shader.vertexShader, /vRoadTrace = vec3\(position\.xz, traceLane\)/);
  assert.match(shader.fragmentShader, /uRoadTrace\.xy/);
  assert.equal(shader.uniforms.uRoadBurnCount.value, 0);
  const { position, traceLane } = asphalt.geometry.attributes;
  assert.ok(position.count > 0 && traceLane.count === position.count);
  const offset = i => traceLane.getX(i) - (2 * position.getZ(i) - position.getX(i)) / Math.sqrt(5);
  assert.ok([1.65, 4.95].some(center => Math.abs(Math.abs(offset(0)) - center) < 0.00001));
  for (let i = 0; i < position.count; i++) assert.ok(Math.abs(offset(i) - offset(0)) < 0.00001);
});

test("a disabled or clean road keeps the original shader and attributes", () => {
  const { ground, asphalt, group } = street();
  const original = asphalt.material.onBeforeCompile;
  for (const spec of [null, { day: 0, decay: 0.8 }, { day: 60, aging: false },
    { day: 60, traces: false }, { day: 60, decay: 0 }]) {
    patchRoadTraces(ground, resolveDisaster(spec), "BEL", [0, 0], roads);
    assert.equal(asphalt.material.onBeforeCompile, original);
    assert.ok(!asphalt.geometry.hasAttribute("traceLane"));
  }
  assert.deepEqual(streetSurfaces(new Group()), {});
  [group.children[0], group.children[1]] = [group.children[1], group.children[0]];
  assert.deepEqual(streetSurfaces(ground), {});
});

test("oil and track positions survive rewinds, while burn sites use authored scene coordinates", () => {
  function sample(day, seed = 3, city = "BEL") {
    const { ground, asphalt } = street();
    const spec = { day, seed, hotspots: [{ kind: "looting", at: [0, 0] }, { kind: "burn", at: [8, 6] }] };
    patchRoadTraces(ground, resolveDisaster(spec), city, [12, 4], roads);
    const { uRoadTrace, uRoadBurnCount, uRoadBurns } = shaderOf(asphalt).uniforms;
    assert.equal(uRoadBurnCount.value, 1);
    assert.deepEqual([...uRoadBurns.value.slice(0, 2)], [20, 10]);
    return { phase: uRoadTrace.value.slice(0, 2), age: uRoadTrace.value[2], lane: asphalt.geometry.attributes.traceLane.array };
  }
  const late = sample(60);
  let previous = 0;
  for (const day of [1, 3, 7, 15, 30, 60]) {
    const actual = sample(day);
    assert.deepEqual(actual.phase, late.phase);
    assert.deepEqual(actual.lane, late.lane);
    assert.ok(actual.age > previous && actual.age <= 1);
    previous = actual.age;
  }
  assert.notDeepEqual(sample(60, 31).phase, late.phase);
  assert.notDeepEqual(sample(60, 3, "ALD").phase, late.phase);
  assert.deepEqual(sample(60), late);
});
