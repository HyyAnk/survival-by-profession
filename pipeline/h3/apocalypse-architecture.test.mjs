import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { buildModel, meshBySlotN } from "../../channel/atlas/kit/kit.mjs";
import * as office from "../../channel/atlas/kit/models/office_tower.mjs";
import * as midrise from "../../channel/atlas/kit/models/office_midrise.mjs";
import { resolveDisaster } from "../../channel/h3/engine/city-disaster.js";
import { structureHistory, smokeSources } from "../../channel/h3/engine/city-disaster-buildings.js";
import { createRegions } from "../../channel/h3/engine/city-disaster-regions.js";
import { collapseStoreys } from "../../channel/h3/engine/city-collapse.js";
import { createCity } from "../../channel/h3/engine/city.js";

const palette = JSON.parse(fs.readFileSync(new URL("../../channel/atlas/kit/palette.json",import.meta.url)));
const block = (x,z,i) => ({ m: "office_midrise", p: { w: 22, d: 18, floors: 9, seed: i }, at: [x,z], rot: 0 });
const layout = { city: "BEL", size_m: [920,520], roads: [], lots: [], mass: [],
  place: Array.from({ length: 360 }, (_,i) => block(30*(i%24-12),28*(Math.floor(i/24)-7),i)) };
const at = (t, options = {}) => resolveDisaster({ day: 1+Math.floor(t/24), hour: t%24, ...options });
function visit(d, origin = [0,0], source = layout) {
  return structureHistory(source,d,d && createRegions(source,d),origin);
}

test("fire fronts arrive in groups, burn out and leave permanent, rewindable damage", () => {
  const before = structuredClone(layout);
  const late = visit(at(288)), first = visit(at(12));
  assert.ok(first.fires.size > 0 && late.fires.size > first.fires.size);
  assert.ok([...late.fires.values()].some(v => v.collapsed && !v.active));
  let previous = visit(at(0));
  assert.equal(previous.fires.size + previous.levels.size, 0);
  for (const t of [3,6,12,24,72,168,288,720]) {
    const now = visit(at(t));
    for (const [i,level] of previous.levels) assert.ok(now.levels.get(i) >= level);
    for (const [i,fire] of previous.fires) {
      const next = now.fires.get(i);
      assert.equal(next.start,fire.start);
      assert.ok(next.age >= fire.age);
      if (!fire.active) assert.equal(next.active,false);
    }
    previous = now;
  }
  assert.deepEqual(visit(at(12)),first);
  assert.deepEqual(visit(at(288),[287,-80]),late);
  assert.notDeepEqual(visit(at(288,{seed:9})),late);
  assert.deepEqual(layout,before);
});

test("scripted fires keep their stage origin and spread across cell boundaries only after arrival", () => {
  const area = { ...layout, place: [block(69,-7,1),block(118,-7,2),block(151,-7,3)] };
  const spec = { density: { damage: .0001 }, hotspots: [{ kind: "burn", at: [10,3], startHour: 6 }] };
  const sample = t => structureHistory(area,at(t,spec),() => ({ speed: 1, onset: 0, hours: t,
    damage: 0, disruption: 0 }),[59,-10]);
  assert.equal(sample(5.99).fires.size,0);
  assert.equal(sample(6).levels.get(0),2);
  assert.equal(sample(9).levels.get(0),3);
  assert.equal(sample(16).fires.has(1),false);
  assert.ok(sample(17).fires.get(1).active);
  assert.equal(sample(60).fires.get(0).active,false);
  assert.equal(sample(60).levels.get(0),3);
  assert.equal(sample(60).fires.has(2),false);
});

test("day zero, zero density and non-building placements never receive structural fire damage", () => {
  for (const d of [null,at(720,{density:{damage:0}})]) {
    const h = visit(d);
    assert.equal(h.fires.size+h.levels.size,0);
  }
  const excluded = [{prop:true},{bridge:true},{submerged:true},{m:"pocket_park"},{m:"parking_lot"}];
  const area = { ...layout, place: excluded.map(p => ({ ...block(0,0,1), ...p })) };
  const h = visit(at(720,{hotspots:[{kind:"burn",at:[0,0]}]}),[0,0],area);
  assert.equal(h.fires.size+h.levels.size,0);
});

test("automatic plume slots omit extinguished and unstaged sites, stay separated and capped", () => {
  const fires = new Map(layout.place.map((_,i) => [i,{ active: i%2 === 0 }]));
  const sites = smokeSources(layout,at(6),fires,[0,0],() => 4,pl => pl.at[0] <= 0);
  assert.equal(sites.length,6);
  for (const [i,p] of sites.entries()) {
    assert.ok(p.x > 0 && p.y > 4);
    assert.ok(fires.get(layout.place.findIndex(q => q.at[0] === p.x && q.at[1] === p.z)).active);
    assert.ok(sites.slice(i+1).every(q => Math.hypot(q.x-p.x,q.z-p.z) >= 52));
  }
});

test("real multi-storey shells retain entrances and a matching broken silhouette at all LODs", () => {
  for (const [model,params] of [[office,{seed:31050,w:46,d:38,floors:36}],
    [midrise,{seed:36545,w:22,d:18,floors:9}]]) {
    const roofs = [];
    for (const lod of [0,1,2]) {
      const r = buildModel(model,{ ...params,damage:{level:3,seed:25} },lod);
      const before = structuredClone({ bbox:r.bbox, anchors:r.anchors });
      assert.ok(collapseStoreys(r,25));
      assert.ok(r.bbox.max[1] < before.bbox.max[1]);
      assert.deepEqual(r.anchors,before.anchors);
      const pieces = r.parts.filter(p => p.name === "broken storey");
      assert.ok(pieces.length >= 6);
      for (const p of pieces) for (const v of p.tris) for (const k of [0,2]) {
        assert.ok(v[k] >= before.bbox.min[k]-1 && v[k] <= before.bbox.max[k]+1, "detached slab");
      }
      for (const {pos,nrm} of Object.values(meshBySlotN(r))) {
        assert.equal(pos.length,nrm.length);
        assert.ok(pos.every(Number.isFinite) && nrm.every(Number.isFinite));
      }
      roofs.push(r.bbox.max[1]);
    }
    assert.equal(new Set(roofs).size,1);
  }
});

test("the city stages fire skins through near and coarse tiles and keeps control scenes clean", () => {
  const single = { ...layout, place: [block(0,0,36545)] };
  function render(day) {
    const city = createCity({ layout:single, kit:{LIB:{office_midrise:midrise},palette},
      signs:false,horizon:null,toonGrad:null,disaster:{day,seed:7,hotspots:[{kind:"burn",at:[6,6]}],density:{traffic:0,debris:0,bodies:0}} });
    city.prepare({position:{x:5,y:6,z:4}});
    city.update({position:{x:480,y:9,z:9}},false);
    return [...city.tiles.values()].filter(t => t.items.some(i => i.m === "office_midrise")).flatMap(t => t.levels.filter(Boolean).map(l =>
      l.children.filter(m => m.geometry?.attributes.burnData)));
  }
  assert.equal(render(0).flat().length,0);
  const damaged = render(60);
  assert.ok(damaged.length >= 3 && damaged.every(m => m.length > 0));
  for (const mesh of damaged.flat()) {
    const a = mesh.geometry.attributes;
    for (const attr of Object.values(a)) assert.equal(attr.count,a.position.count);
    assert.ok(a.burnData.array.every(Number.isFinite));
  }
});
