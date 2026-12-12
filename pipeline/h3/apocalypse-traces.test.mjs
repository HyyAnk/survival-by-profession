import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import * as shop from "../../channel/atlas/kit/models/shopfront_walkup.mjs";
import { buildModel } from "../../channel/atlas/kit/kit.mjs";
import { ShaderLib } from "../../channel/h3/vendor/three.module.js";
import { createCity } from "../../channel/h3/engine/city.js";
import { resolveDisaster, validateDisasterSpec } from "../../channel/h3/engine/city-disaster.js";
import { tracePolicy } from "../../channel/h3/engine/city-trace-state.js";
import { shardSites } from "../../channel/h3/engine/city-trace-facade.js";
import { traceTile } from "../../channel/h3/engine/city-trace-material.js";

const origin = [556, -188];
const hero = { m: "shopfront_walkup", p: { seed: 5834, w: 12, d: 14, floors: 2, corner: true },
  at: [547.69, -202.63], rot: 88, lot: "BEL-FIN-0523" };
const neighbor = { ...hero, p: { ...hero.p, seed: 200 }, at: [548, -219] };
const change = (day, detail) => ({ day, lot: hero.lot, buildingSeed: hero.p.seed, ...detail });
const surfaceEvents = [
  change(7, { scorch: true }), change(1, { marks: true, glass: "cracked" }),
  change(3, { glass: "partial" }), change(30, { glass: "intact" }), change(30, { glass: "shattered" }),
  change(60, { marks: false, scorch: false, glass: "intact" }),
];
const policy = (day, spec = {}) => tracePolicy(resolveDisaster({ day, seed: 7, surfaceEvents, ...spec }), "BEL", origin);

test("validate the trace switch, precise address, time and changed fields", () => {
  assert.deepEqual(validateDisasterSpec({ traces: false, surfaceEvents }).errors, []);
  for (const value of [0, "false", null, []]) assert.ok(validateDisasterSpec({ traces: value }).errors.length);
  for (const value of [null, {}, [null], [change(0, { marks: true })], [change(1.5, { scorch: false })],
    [change(1, {})], [change(1, { lot: " ", marks: true })], [change(1, { buildingSeed: "1", marks: true })],
    [change(1, { marks: 1 })], [change(1, { scorch: null })], [change(1, { glass: "broken" })]]) {
    assert.match(validateDisasterSpec({ surfaceEvents: value }).errors.join(" "), /disaster\.surfaceEvents/);
  }
});

test("replay by shop, keep same-day order, never leak a repair to another tenant", () => {
  const copy = structuredClone(surfaceEvents);
  for (const spec of [{ traces: false }, { aging: false }]) assert.equal(policy(30, spec), null);
  assert.equal(policy(0, { decay: 1 }), null);
  const days = [1, 3, 7, 15, 30, 60];
  const visits = days.map(day => policy(day)(hero, 0));
  assert.deepEqual(visits.map(v => v.glass), ["cracked", "partial", "partial", "partial", "shattered", "intact"]);
  assert.deepEqual(visits.map(v => v.scorch), [false, false, true, true, true, false]);
  assert.equal(new Set(visits.map(v => v.id)).size, 1);
  assert.notEqual(visits[0].id, policy(1, { seed: 8 })(hero, 0).id);
  for (const day of [...days].reverse()) {
    const visit = policy(day);
    assert.deepEqual(visit(neighbor, 0), policy(day, { surfaceEvents: [] })(neighbor, 0));
    assert.deepEqual(visit(hero, 0), visits[days.indexOf(day)]);
    assert.equal(visit(hero, 0).marks, day !== 60);
    assert.equal(visit(hero, 0).grime, day !== 60);
  }
  assert.deepEqual(surfaceEvents, copy);
});

test("age alone cannot shatter glass or scorch a wall, hotspots use stage coordinates", () => {
  const clean = policy(60, { surfaceEvents: [] });
  assert.equal(clean(hero, 0).glass, "intact");
  assert.equal(clean(hero, 0).scorch, false);
  assert.equal(clean(hero, 1).glass, "cracked");
  assert.equal(clean(hero, 2).scorch, true);
  assert.equal(clean({ ...hero, prop: true }, 2), null);
  const hotspots = ["burn", "looting"].map(kind => ({ kind, at: [-8, -15], radius: 2 }));
  const hot = policy(3, { hotspots, surfaceEvents: [] });
  assert.equal(hot(hero, 0).glass, "cracked");
  assert.equal(hot(hero, 0).scorch, true);
  assert.equal(hot(neighbor, 0).scorch, false);
  const repair = policy(60, { hotspots })(hero, 2);
  assert.equal(repair.glass, "intact");
  assert.equal(repair.scorch, false);
});

test("shards follow the same window across days and respect exclusion circles and D2", () => {
  const model = pl => buildModel(shop, { ...pl.p, city: "BEL" });
  const sites = (day, clear = [], omitted = false, damaged = new Map()) =>
    shardSites([hero], policy(day), origin, clear, () => omitted, damaged, model);
  const first = sites(3);
  assert.equal(first.length, 1);
  assert.deepEqual(first, sites(30));
  const [[x, z]] = first;
  assert.ok(x > hero.at[0] && Math.abs(z - hero.at[1]) > 2);
  for (const result of [sites(1), sites(60), sites(7, [[x, z, 1]]), sites(7, [], true),
    sites(7, [], false, new Map([[0, 2]]))]) assert.deepEqual(result, []);
});

const palette = JSON.parse(fs.readFileSync(new URL("../../channel/atlas/kit/palette.json", import.meta.url)));
function renderData(day, overrides) {
  const layout = { city: "BEL", size_m: [1300, 600], roads: [], lots: [], mass: [], place: [hero, neighbor] };
  const before = structuredClone(layout);
  const city = createCity({ layout, kit: { LIB: { shopfront_walkup: shop }, palette }, signs: false,
    horizon: null, toonGrad: null, disaster: { day, seed: 7, surfaceEvents,
      density: { damage: 0, traffic: 0, bodies: 0, debris: 0 }, ...overrides } });
  for (const x of [556, 1000, 1600, 556]) city.prepare({ position: { x, y: 2, z: -188 } });
  assert.deepEqual(layout, before);
  assert.deepEqual(city.stats.missing, {});
  const tiles = new Map();
  for (const t of city.tiles.values()) t.levels[0].traverse(mesh => {
    if (!mesh.isMesh) return;
    const { position, ...attrs } = mesh.geometry.attributes;
    const sh = { ...ShaderLib.toon, uniforms: {} };
    mesh.material.onBeforeCompile(sh);
    assert.equal(Boolean(sh.uniforms.uTraceSheet), !!attrs.trace0);
    for (const [key, attr] of Object.entries(attrs)) {
      if (!/^trace\d+$/.test(key)) continue;
      assert.ok(sh.vertexShader.includes("attribute vec4 " + key + ";"));
      assert.match(sh.fragmentShader, /totalEmissiveRadiance \*= traceLight/);
      assert.equal(attr.count, position.count);
      assert.ok(attr.array.every(Number.isFinite));
      for (let i = 0; i < attr.count; i++) {
        if (!attr.getW(i)) continue;
        const tile = attr.getZ(i) >> 1;
        tiles.set(tile, (tiles.get(tile) || 0) + 1);
      }
    }
  });
  return { tiles, geometry: [city.colliders, city.anchors, city.stats.tris] };
}

test("real City Kit keeps wall stains under soot and preserves all three LODs and entrances", () => {
  const base = renderData(30, { traces: false });
  assert.ok(base.geometry[2].every(n => n > 0));
  assert.equal(base.tiles.size, 0);
  assert.equal(renderData(30, { aging: false }).tiles.size, 0);
  assert.equal(renderData(0).tiles.size, 0);
  for (const day of [1, 3, 7, 15, 30, 60]) {
    const { tiles, geometry } = renderData(day);
    assert.deepEqual(geometry, base.geometry);
    const count = mode => tiles.get(traceTile(mode, 0) >> 1) ?? 0;
    assert.equal(count("cracked"), day === 1 ? 6 : 0);
    assert.equal(count("partial"), day >= 3 && day < 30 ? 6 : 0);
    assert.equal(count("shattered"), day === 30 ? 6 : 0);
    assert.equal(count("scorch") > 0, day >= 7 && day < 60);
    if (day < 60) assert.ok(count("hand") >= 6 && count("grime") >= 6);
  }
});
