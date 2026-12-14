import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { Group, MeshToonMaterial, ShaderLib } from "../../channel/h3/vendor/three.module.js";
import * as street_kit from "../../channel/atlas/kit/models/street_kit.mjs";
import * as apocalypse_infra from "../../channel/atlas/kit/models/apocalypse_infra.mjs";
import * as apocalypse_debris from "../../channel/atlas/kit/models/apocalypse_debris.mjs";
import { createCity } from "../../channel/h3/engine/city.js";
import { resolveDisaster, generateDisasterPlacements } from "../../channel/h3/engine/city-disaster.js";
import { planDisasterSites } from "../../channel/h3/engine/city-disaster-sites.js";
import { buildStreets } from "../../channel/h3/engine/city-streets.js";
import { patchRoadTraces, streetSurfaces } from "../../channel/h3/engine/city-trace-road.js";
import { patchSurfaceDamage } from "../../channel/h3/engine/city-surface-damage.js";

const rows = ["lamp","hydrant","bin","cafe_set"];
const fixtures = rows.flatMap((piece,r) => Array.from({ length: 100 }, (_,i) => ({
  m: "street_kit", p: { piece, seed: i+1 }, at: [12*i-600,20*r], rot: 90, prop: true,
})));
const shops = Array.from({ length: 32 }, (_,i) => ({
  m: "shopfront_walkup", p: { w: 14, d: 10, seed: i+1 }, at: [30*i-480,-40], rot: 90,
}));
const layout = { city: "BEL", size_m: [1400,300], place: [...fixtures,...shops], roads: [], lots: [], mass: [] };
const damage = level => new Map(shops.map((_,i) => [fixtures.length+i,level]));
const day = (d, opts) => resolveDisaster({ day: d, density: { bodies: 0 }, ...opts });
const visit = (d, opts) => generateDisasterPlacements({ layout, disaster: day(d), buildingDamage: damage(3), ...opts });

test("fixture replacements follow the local clock, original base and clear circles", () => {
  const before = structuredClone(layout), late = visit(30), early = visit(1);
  assert.equal(visit(0).items.length,0);
  assert.ok(early.skipIdx.size > 0 && early.skipIdx.size < late.skipIdx.size);
  assert.deepEqual(visit(30),late);
  assert.deepEqual(layout,before);
  const { events } = planDisasterSites({ layout, disaster: day(30) });
  const replacements = events.filter(e => e.kind === "fixture");
  assert.equal(replacements.length,late.skipIdx.size);
  assert.equal(new Set(replacements.map(e => fixtures[e.replaces].p.piece)).size,4);
  for (const e of replacements) {
    const active = early.items.some(p => p.eventId === e.id);
    assert.equal(early.skipIdx.has(e.replaces),active);
    const pl = late.items.find(p => p.eventId === e.id);
    const angle = pl.rot*Math.PI/180, offset = pl.p.piece === "fallen_pole" ? 1.75 : 0;
    assert.ok(Math.hypot(pl.at[0]-offset*Math.sin(angle)-e.at[0],pl.at[1]-offset*Math.cos(angle)-e.at[1]) < .01);
  }
  const one = replacements[0];
  const cleared = visit(30,{ clear: [[...one.at,1]] });
  assert.ok(!cleared.skipIdx.has(one.replaces) && !cleared.items.some(p => p.eventId === one.id));
  assert.deepEqual(cleared.items, late.items.filter(p => p.eventId !== one.id));
  assert.equal(visit(30,{ waterAt: () => true }).skipIdx.size,0);
  assert.equal(visit(30,{ disaster: day(30,{ density: { debris: 0, bodies: 0 } }) }).items.length,0);
});

test("shop debris stays on the rotated frontage, with valid kit pieces and damage gates", () => {
  const all = visit(30), intact = visit(30,{ buildingDamage: damage(0) });
  const street = all.items.filter(p => p.eventId.includes(":storefront:"));
  const lib = { apocalypse_infra, apocalypse_debris };
  for (const pl of all.items) assert.ok(lib[pl.m].meta.pieces.includes(pl.p.piece));
  assert.equal(intact.stats.lootedShops,0);
  assert.ok(all.stats.lootedShops > 0 && all.stats.lootedShops <= shops.length);
  for (const pl of street) {
    const host = shops.find(s => pl.eventId.includes(":"+s.at+":"));
    assert.ok(pl.at[0] > host.at[0]+5 && pl.at[0] < host.at[0]+10);
    assert.ok(Math.abs(pl.at[1]-host.at[1]) < 7);
  }
  for (const options of [{ isOmittedPlace: pl => !pl.prop }, { streets: { inRoad: () => true } }]) {
    assert.ok(!visit(30,options).items.some(p => p.eventId.includes(":storefront:")));
  }
  assert.equal(visit(30,{ isOmittedPlace: () => true }).items.length,0);
  assert.ok(!visit(30,{ buildingDamage: damage(2) }).items.some(p => p.p.piece === "rubble_mound"));
});

test("powered lamp count and layout tiles exclude broken posts", () => {
  const palette = JSON.parse(fs.readFileSync(new URL("../../channel/atlas/kit/palette.json",import.meta.url)));
  const city = createCity({ layout: { ...layout, place: fixtures.slice(0,100) },
    kit: { LIB: { street_kit, apocalypse_infra }, palette }, signs: false, horizon: null,
    toonGrad: null, massGlow: true, disaster: { day: 30, blackout: false } });
  const { poweredLamps, totalLamps, fallenLamps } = city.stats.disaster;
  const tiles = [...city.tiles.values()].flatMap(t => t.items);
  assert.ok(fallenLamps > 0);
  assert.equal(totalLamps,100);
  assert.equal(poweredLamps,100-fallenLamps);
  assert.equal(tiles.filter(p => p.p.piece === "lamp").length,poweredLamps);
  const poles = tiles.filter(p => p.p.piece === "fallen_pole");
  assert.equal(poles.length,fallenLamps);
  for (const pole of poles) {
    city.prepare({ position: { x: pole.at[0], y: 3, z: pole.at[1] } });
    assert.equal(city.blocked(...pole.at)?.model, "apocalypse_infra");
    assert.equal(city.blocked(pole.at[0],pole.at[1]+5), null);
  }
});

const roads = [{ id: "a", cls: "arterial", w: 18, walk: 2.5, line: [[-55,0],[55,0]] }];
const car = { m: "car", prop: false, p: { state: "burnt", seed: 3 }, at: [0,0], rot: 90 };
function render(d, items, clear) {
  const ground = new Group();
  const { group } = buildStreets({ layout: { roads, size_m: [140,100] },
    colors: { road: "#525457", walk: "#a0a0a0" }, toon: color => new MeshToonMaterial({ color }),
    landAt: () => 0, roadY: () => () => 0 });
  ground.add(group);
  const { asphalt, pavement } = streetSurfaces(ground), marks = group.getObjectByName("ground:marks");
  patchRoadTraces(ground,d,"BEL",[0,0],roads);
  const meshes = group.children.length;
  patchSurfaceDamage(ground,d,items,clear);
  assert.equal(group.children.length,meshes);
  return [asphalt,pavement,marks].map(m => {
    const shader = { ...ShaderLib.toon, uniforms: {} };
    m.material.onBeforeCompile(shader);
    return shader.uniforms;
  });
}

test("one shared field covers markings, asphalt and sidewalk, with paired tracks behind the car", () => {
  const hydrant = { prop: true, p: { piece: "broken_hydrant" }, at: [14,8], rot: 0 };
  const [road,walk,paint] = render(day(12),[car,hydrant],[[-8,0,1]]);
  assert.ok(road.uRoadTrace);
  const map = road.uDamageMap.value;
  assert.equal(map,walk.uDamageMap.value);
  assert.equal(map,paint.uDamageMap.value);
  const { data,width,height } = map.image, [x0,z0,sx,sz] = road.uDamageUV.value;
  const pixel = (x,z,c) => data[4*(Math.floor((z-z0)*sz*height)*width+Math.floor((x-x0)*sx*width))+c];
  assert.ok(pixel(0,0,0) > 200 && pixel(14,8,2) > 200);
  for (const side of [-.77,.77]) {
    assert.ok(pixel(-5,side,3) > 100);
    assert.equal(pixel(5,side,3),0);
    assert.equal(pixel(-8,side,3),0);
  }
  assert.equal(pixel(-5,0,3),0);
  assert.deepEqual(render(day(12),[car,hydrant],[[-8,0,1]])[0].uDamageMap.value.image.data,data);
});

test("no projection in clean, disabled or empty scenes", () => {
  for (const d of [day(0),day(1,{ aging: false }),day(1,{ traces: false }),day(1,{ decay: 0 })]) {
    for (const u of render(d,[car])) assert.equal(u.uDamageMap,undefined);
  }
  assert.equal(render(day(12),[])[0].uDamageMap,undefined);
});
