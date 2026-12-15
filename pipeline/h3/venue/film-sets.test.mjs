import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { filmPlan, installFilmSet, localProposal, reviewOutput } from "./film-sets.mjs";
import { setChecks } from "./fit/design-evidence.mjs";
import { venues } from "./registry.mjs";
import { compileSceneProps } from "../compile/props.mjs";
import { buildSet } from "../compile/set.mjs";
import { filmSet as bridge } from "../compile/venues/southport_bridge.mjs";
import { filmSet as aquatics } from "../compile/venues/v_aquatics.mjs";
import { filmSet as depot } from "../compile/venues/v_bus_megadepot.mjs";
import { filmSet as stadium } from "../compile/venues/v_olympic_stadium.mjs";
import { filmSet as landing } from "../compile/venues/west_landing.mjs";
import { productionDesign } from "./fit/design.mjs";

test("unreviewed source changes and production output paths fail closed", () => {
  assert.throws(() => filmPlan({ episode_id: "H3-E047", front: {} }), /stale/);
  assert.throws(() => filmPlan({ episode_id: "H3-E048" }), /Missing/);
  const dir = path.resolve("episodes/example"), scratch = path.join(dir, "reviews/test");
  for (const out of [dir, path.join(dir, "h3"), path.join(dir, "reviews"), scratch + "/../../h3"])
    assert.throws(() => reviewOutput(dir, out, true), /--out/);
  assert.throws(() => reviewOutput(dir, scratch, false), /--sets-local/);
  reviewOutput(dir, scratch, true);
});

test("local proposals have a review target without entering the production registry", () => {
  assert.equal(localProposal("unlisted"), null);
  for (const id of ["southport_bridge", "west_landing"]) {
    assert.equal(localProposal(id).episode, "H3-E047");
    assert.equal(venues.resolve({ category: id }), null);
    const result = execFileSync(process.execPath, ["pipeline/h3/venue-board.mjs", "--unit", id], { encoding: "utf8" });
    assert.match(result, /H3-E047 local proposal/);
  }
});

test("set installation rejects lost marks, ambiguous IDs and empty feature labels", () => {
  const stage = () => ({ marks: new Map([["door", {}]]), world: { prefabs: [] } });
  const install = build => installFilmSet(stage(), { build });
  assert.throws(() => install(s => s.marks.clear()), /Lost stage mark/);
  assert.throws(() => install(s => s.world.prefabs.push({id:"a"}, {id:"a"})), /Duplicate/);
  assert.throws(() => install(s => s.world.prefabs.push({id:"a",type:"dressing",setFeature:"gap",parts:[]})), /feature/);
  assert.throws(() => install(s => s.world.prefabs.push({id:"a",on:"gone"})), /Unknown support/);
});

test("replacing a wall retires just its automatic fixtures and records the removal", () => {
  const prefabs = [{id:"wall"}, {id:"alarm",on:"wall"}, {id:"other"}];
  const set = { marks: new Map(), world: {prefabs} };
  installFilmSet(set, {build: s => s.world.prefabs.shift()});
  assert.deepEqual(set.world.prefabs, [{id:"other"}]);
  assert.deepEqual(set.world.filmSet.removed, ["alarm"]);
});

function model(factory, place, zone, scene, coaches) {
  const layout = { zones: [{ id: zone }], marks: [], doors: [] };
  const spec = factory({ place, scene, day: 0, layout, coaches });
  const set = buildSet(spec.layout, { place });
  installFilmSet(set, { ...spec, info: { status: "review" } });
  assert.equal(set.world.city, undefined);
  assert.ok(spec.views.length >= 2);
  return set.world;
}

test("Bayfront has actual water, eight lanes and six seating blocks behind the gallery", () => {
  const pool = model(aquatics, "competition pool", "pool", 3);
  assert.deepEqual(pool.prefabs.find(p => p.type === "water_surface").size, [50,20]);
  assert.equal(pool.prefabs.filter(p => p.setFeature === "lanes").length, 8);
  const gallery = model(aquatics, "east gallery", "gallery", 27);
  assert.ok(gallery.prefabs.some(p => p.setFeature === "glazing" && p.width >= 50));
  assert.equal(gallery.prefabs.filter(p => p.setFeature === "stands").length, 6);
  const towels = model(aquatics, "towel room", "towels", 13);
  assert.ok(!towels.prefabs.some(p => p.type === "water_surface"));
});

test("geometry evidence comes from rendered assemblies and never substitutes for a water surface", () => {
  const scene = {place:"competition pool",lines:[]};
  const part = {k:"box",p:[1,2,3],s:[2,1,1]};
  const prefabs = ["lanes","water"].map(id => ({id,type:"dressing",setFeature:id,parts:[part]}));
  const check = world => setChecks(scene, {look:"Eight swimming lanes"}, world);
  assert.ok(check({prefabs}).every(c => c.status === "absent"));
  const checks = check({prefabs,filmSet:{id:"review"}});
  assert.equal(checks.find(c => c.id === "water").status, "absent");
  assert.equal(checks.find(c => c.id === "lanes").status, "measure");
});

test("Southport keeps the lower route and rail cut, without duplicate staged coaches", () => {
  const a = model(bridge, "southport bridge", "bridge", 50);
  const b = model(bridge, "southport bridge", "bridge", 51, [{}]);
  assert.equal(a.prefabs.filter(p => p.item === "bus").length, 6);
  assert.equal(b.prefabs.filter(p => p.item === "bus").length, 0);
  for (const key of ["walkway", "gap", "rail"])
    assert.deepEqual(a.prefabs.find(p => p.setFeature === key)?.parts, b.prefabs.find(p => p.setFeature === key).parts);
  const yard = model(depot, "southport depot", "depot", 40, [{}]);
  assert.equal(yard.prefabs.filter(p => p.setFeature === "bays").length, 6);
  assert.ok(!yard.prefabs.some(p => p.id === "southport_coach_6"));
});

test("a narrated coach already on its own path is absent from handheld items", () => {
  const { items } = compileSceneProps({
    people: [{ id: "you", pos: [0,0], hands: {} }], props: [{ id:"bus", variant:"coach", prop:"six", name:"coach six" }],
    D:4, L:[{ text:"You take coach six.", a:1, b:2 }], tr:new Map([["you", {segs:[]}]]),
    findMark:() => null, subjectOf:() => null, set:{world:{prefabs:[]}, marks:new Map()}, busy:new Map(),
    vehCompiled:{vehicles:[{model:{id:"bus",variant:"coach"}}]},
  });
  assert.deepEqual(items, []);
});

test("Olympic approach and empty apron support different shots of one location", () => {
  const road = model(stadium, "team road", "road", 32);
  assert.ok(road.prefabs.some(p => p.setFeature === "billboard"));
  const venue = model(stadium, "olympic stadium", "stadium", 35);
  for (const feature of ["bays", "tunnel", "scoreboard"])
    assert.ok(venue.prefabs.some(p => p.setFeature === feature));
  assert.ok(!venue.prefabs.some(p => p.item === "bus"));
});

test("a local landing becomes inspectable without granting reuse or spawning another coach", () => {
  const place = "west landing";
  const world = model(landing, place, "landing_zone", 52, [{}]);
  assert.ok(!world.prefabs.some(p => p.item === "bus"));
  assert.equal(world.prefabs.filter(p => p.setFeature === "bench").length, 4);
  const ep = { front: {building_map:[{ place, new:{ near:"BEL-busdepot" }, look:"Stone benches" }]},
    scenes:[{ n:52, place, lines:[] }] };
  const plan = productionDesign(ep, {stages:new Map([[52, {world,evidence:"compiled"}]])});
  assert.equal(plan.locations[0].status, "review");
  assert.equal(plan.locations[0].action, "inspect");
});
