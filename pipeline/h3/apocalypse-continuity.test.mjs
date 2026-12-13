import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import * as shopfront from "../../channel/atlas/kit/models/shopfront_walkup.mjs";
import { ShaderLib } from "../../channel/h3/vendor/three.module.js";
import { createCity } from "../../channel/h3/engine/city.js";
import {
  generateDisasterPlacements, resolveDisaster, validateDisasterSpec,
} from "../../channel/h3/engine/city-disaster.js";
import { dressStage } from "./compile/dressing.mjs";
import { buildSet } from "./compile/set.mjs";

const days = [0, 1, 3, 7, 15, 30, 60];
const scratch = fileURLToPath(new URL("../../scratchpad/h3-v2-apocalypse/", import.meta.url));

function roomVisits(t) {
  fs.mkdirSync(scratch, { recursive: true });
  const dir = fs.mkdtempSync(path.join(scratch, "continuity-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const roomFile = room => path.join(dir, room + ".json");
  const stateFile = path.join(dir, "hall.state.json");
  function visit(room, day, seed = 19, aging = true) {
    const kind = room === "hall" ? "corridor" : "storage";
    const { world, zones, disaster } = buildSet({
      category: "metro_station", outdoor: false, doors: [], marks: [],
      zones: [{ id: room, kind, size: [9, 7], at: [0, 0] }],
    }, { day, seed });
    dressStage({ world, zones, disaster, roomFile, seed, aging, stateFile: room === "hall" ? stateFile : null });
    return world.prefabs.filter(p => p.type === "dressing");
  }
  return { visit, roomFile, stateFile };
}

test("room pools replay independently of visit order, including a late first visit and a memory", t => {
  const { visit, roomFile } = roomVisits(t);
  const late = visit("hall", 60);
  const saved = fs.readFileSync(roomFile("hall"), "utf8");
  const visits = days.map(day => visit("hall", day));
  assert.deepEqual(visits[0], visit("hall", 60, 19, false));
  assert.deepEqual(visits.at(-1), late);
  assert.equal(new Set(visits.map(p => JSON.stringify(p))).size, days.length);
  for (const day of [...days].reverse()) {
    visit("store", 60 - day);
    assert.deepEqual(visit("hall", day), visits[days.indexOf(day)], "return on day " + day);
  }
  // Reuse the identical pool to isolate the seed for wear from the seed for placement.
  assert.deepEqual(visit("hall", 0, 24), visits[0]);
  assert.notDeepEqual(visit("hall", 60, 24), late);
  assert.equal(fs.readFileSync(roomFile("hall"), "utf8"), saved);
});

test("authored evidence is replaced and removed on cue, even when automatic wear is disabled", t => {
  const { visit, stateFile } = roomVisits(t);
  const first = { id: "notice", type: "dressing", parts: [
    { k: "decal", t: "paper", p: [1, 0.012, 2], s: [0.21, 0.297] },
  ] };
  const revised = { ...first, parts: [{ ...first.parts[0], c: "#f0d497" }] };
  const timeline = [
    { day: 30, remove: ["notice"] }, { day: 3, add: [first] },
    { day: 7, remove: ["notice"] }, { day: 7, add: [revised] },
  ];
  for (const aging of [true, false]) {
    fs.writeFileSync(stateFile, JSON.stringify({ aging, timeline }));
    for (const day of [60, 3, 7, 30, 1, 15, 0]) {
      const expected = day < 3 || day >= 30 ? [] : [day < 7 ? first : revised];
      assert.deepEqual(visit("hall", day).filter(p => p.id === first.id), expected);
      assert.ok(!visit("store", day).some(p => p.id === first.id));
    }
  }
});

test("the city clock keeps overrides and rejects malformed aging switches", () => {
  assert.equal(resolveDisaster({ day: 0 }), null);
  assert.equal(resolveDisaster({ day: 1 }).aging, true);
  for (const aging of [true, false]) {
    const spec = { day: 60, seed: 0, aging, decay: 0, weeds: 0, blackout: false };
    assert.deepEqual(validateDisasterSpec(spec).errors, []);
    const resolved = resolveDisaster(spec);
    for (const [k, value] of Object.entries(spec)) assert.equal(resolved[k], value, k);
  }
  for (const aging of ["false", 0, {}, []]) {
    assert.match(validateDisasterSpec({ day: 1, aging }).errors.join(" "), /disaster\.aging/);
  }
});

function street(day, seed, aging) {
  const disaster = resolveDisaster({ day, seed, aging, hotspots: [{ kind: "checkpoint", at: [40, 30] }] });
  return generateDisasterPlacements({
    disaster, origin: [10, -5], clear: [[0, 0, 18]],
    layout: {
      size_m: [240, 120], roads: [{ cls: "arterial", w: 16, walk: 2, line: [[-110, 0], [110, 0]] }],
      place: [0, 70, 85].map(x => ({ m: "street_kit", prop: true, p: { piece: "car" }, at: [x, 4], rot: 0 })),
    },
  });
}

test("aging leaves the legacy street generator, clear area and authored checkpoint intact", () => {
  for (const day of days) {
    const current = street(day, 17, true);
    assert.deepEqual(current, street(day, 17, false));
    assert.ok(!current.skipIdx.has(0));
    assert.ok(current.items.every(p => Math.hypot(...p.at) >= 18));
    if (day === 0) assert.deepEqual(current.items, []);
    else {
      const checkpoint = current.items.find(p => p.p.piece === "checkpoint_ruin");
      assert.deepEqual(checkpoint.at, [50, 25]);
      assert.equal(checkpoint.solid, true);
    }
  }
  const late = street(60, 17, true);
  assert.notDeepEqual(street(60, 18, true), late);
  street(1, 17, true);
  assert.deepEqual(street(60, 17, true), late);
});

// Exercise the real City Kit and all three LODs, without a DOM, GPU, terrain bake or atlas writes.
const palette = JSON.parse(fs.readFileSync(new URL("../../channel/atlas/kit/palette.json", import.meta.url), "utf8"));
function storefront(day, aging, overrides = {}) {
  const city = createCity({
    layout: {
      city: "BEL", size_m: [140, 100], roads: [], lots: [], mass: [],
      place: [{ m: "shopfront_walkup", lot: "unit", at: [3, 4], rot: 15, p: { seed: 5 } }],
    },
    kit: { LIB: { shopfront_walkup: shopfront }, palette }, signs: false, look: "painted",
    horizon: null, toonGrad: null,
    disaster: { day, aging, density: { damage: 0, debris: 0, traffic: 0, bodies: 0 }, ...overrides },
  });
  const near = { position: { x: 0, y: 2, z: 5 } };
  city.prepare(near);
  for (const x of [500, 1000, 0]) city.update({ position: { ...near.position, x } }, false);
  assert.deepEqual(city.stats.missing, {});
  assert.ok(city.colliders.length && city.anchors.length && city.stats.tris.every(n => n > 0));
  return city;
}

test("an intact storefront keeps its entrances, colliders and LOD budgets across the entire story", () => {
  const structure = city => ({ colliders: city.colliders, anchors: city.anchors, tris: city.stats.tris });
  const baseline = structure(storefront(0, false));
  for (const day of days) {
    assert.deepEqual(structure(storefront(day, true)), baseline, "day " + day);
    assert.deepEqual(structure(storefront(day, false)), baseline, "disabled on day " + day);
  }
});

function toonShader(material) {
  const { vertexShader, fragmentShader } = ShaderLib.toon;
  const shader = { vertexShader, fragmentShader, uniforms: {} };
  material.onBeforeCompile(shader);
  return shader;
}

function fields(city) {
  let facade;
  for (const tile of city.tiles.values()) tile.group.traverse(mesh => {
    if (!mesh.isMesh) return;
    const shader = toonShader(mesh.material);
    const height = mesh.geometry.getAttribute("weatherHeight");
    assert.equal(Boolean(height), Boolean(shader.uniforms.uCityAge));
    if (!height) return;
    assert.equal(height.count, mesh.geometry.getAttribute("position").count);
    assert.ok(height.array.every(Number.isFinite));
    assert.match(shader.vertexShader, /attribute float weatherHeight/);
    assert.match(shader.fragmentShader, /uCityAge\./);
    const value = shader.uniforms.uCityAge.value;
    if (facade) assert.deepEqual(value, facade, "shared field across LODs");
    facade = value;
  });
  const tufts = toonShader(city.paint.tufts.mesh.material);
  const verge = tufts.uniforms.uWeedField?.value;
  assert.equal(tufts.vertexShader.includes("uWeedField."), Boolean(verge));
  return { facade, verge };
}

test("the actual city shaders keep seeded colonies fixed while wear and growth increase", () => {
  const off = { facade: undefined, verge: undefined };
  assert.deepEqual(fields(storefront(0, true)), off);
  assert.deepEqual(fields(storefront(60, false)), off);
  assert.deepEqual(fields(storefront(60, true, { decay: 0, weeds: 0 })), off);
  const late = fields(storefront(60, true));
  const different = fields(storefront(60, true, { seed: 82 }));
  for (const key of ["facade", "verge"]) {
    assert.notDeepEqual(different[key].slice(0, 2), late[key].slice(0, 2));
  }
  let exposure = 0, moss = 0, weeds = 0;
  for (const day of days.slice(1)) {
    const { facade, verge } = fields(storefront(day, true));
    assert.deepEqual(facade.slice(0, 2), late.facade.slice(0, 2));
    assert.ok(facade[2] > exposure && facade[2] <= 1);
    exposure = facade[2];
    if (day <= 7) {
      assert.equal(facade[3], 0);
      assert.equal(verge, undefined);
    } else {
      assert.deepEqual(verge.slice(0, 2), late.verge.slice(0, 2));
      assert.ok(facade[3] > moss && facade[3] <= 1);
      assert.ok(verge[2] > weeds && verge[2] <= 1);
      moss = facade[3];
      weeds = verge[2];
    }
  }
  assert.deepEqual(fields(storefront(60, true)), late);
});
