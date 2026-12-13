import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import * as THREE from "../../../channel/h3/vendor/three.module.js";
import * as furniture from "../../../channel/atlas/kit/models/furniture.mjs";
import { makeItem } from "../../../channel/h3/engine/items.js";
import { fitVenueItem, venueItemKit } from "../../../channel/h3/engine/venue-item-fit.js";
import { componentKinds } from "./component-catalog.mjs";
import { compileComponent, installComponent } from "./components.mjs";
import { spatialPlan } from "./site-plan.mjs";
import { planLayout } from "../compile/building-plan.mjs";
import { buildSet } from "../compile/set.mjs";
import { dressingApi, dressStage, loadOrMakePool } from "../compile/dressing.mjs";
import { dressingIssues } from "./gates.mjs";

const spec = { kind:"chair", room:"west", id:"seat", at:[5,0,5] };
const room = { box:[[-5,0,-5],[5,7,5]] };
const world = () => ({ rooms:{west:room}, prefabs:[] });
const one = (extra = {}, seed = 5) => compileComponent({ ...spec, ...extra }, world(), seed);
const palette = JSON.parse(readFileSync(new URL("../../../channel/atlas/kit/palette.json",import.meta.url)));

test("all component types emit repeatable, finite H3 prefabs in each orthogonal orientation", () => {
  for (const kind of componentKinds) for (let turn=0;turn<4;turn++) {
    const entry = one({kind,turn});
    assert.deepEqual(entry,one({kind,turn}));
    const { meta, prefabs } = entry.component;
    assert.equal(meta.prefabIds.length,prefabs.length);
    assert.ok(prefabs.length);
    assert.ok(Object.values(meta.anchors).flat().every(Number.isFinite));
    const stage = world();
    installComponent(stage,entry.component);
    const issues = dressingIssues(stage,{id:"west",rect:[-5,-5,5,5],furnish:false});
    assert.deepEqual(issues.filter(s=>s.startsWith("COPLANAR")),[],kind);
  }
  assert.notDeepEqual(one(),one({},9));
  assert.equal(one({kind:"window",condition:"broken"}).component.prefabs[1].parts[0].t,"crack");
});

test("atlas furniture geometry, palette and contact points scale together, including a toppled model", () => {
  for (const [kind,key,h] of [["chair","seat",.515],["sofa","seat",.42],["bed","rest",.44]]) {
    for (const scale of [.5,1,1.5]) {
      const { meta } = one({kind,scale}).component;
      assert.ok(Math.abs(meta.anchors[key][1] - scale*h) < .00001);
    }
  }
  const kit = { palette,LIB:{furniture} };
  for (const condition of ["new","worn","broken","toppled"]) {
    const { meta,prefabs:[sp] } = one({condition,material:"accent",size:[.5,1,.55]}).component;
    const styled = venueItemKit(kit,sp.venueFit.color);
    assert.equal(styled.palette.slots.wood,sp.venueFit.color);
    assert.notEqual(kit.palette.slots.wood,sp.venueFit.color);
    const fitted = fitVenueItem(makeItem(styled,sp.item,{params:sp.params}),sp);
    const box = new THREE.Box3().setFromObject(fitted.group,true);
    assert.ok(Math.abs(box.min.y)<1e-5);
    assert.ok(box.getSize(new THREE.Vector3()).distanceTo(new THREE.Vector3(...meta.size))<1e-5);
    if (condition === "toppled") assert.ok(!meta.anchors.seat);
  }
});

test("invalid sizes, slots, duplicate ids, bounds and openings fail before placement", () => {
  for (const extra of [{size:[1,2]}, {kind:"unknown"}, {at:[0,0,0]}, {scale:3}, {size:[.5,1,.5],scale:1},
    {material:"#abc"}, {turn:1.5}, {condition:"sunk"}, {at:[Infinity,0,1]}, {kind:"door",size:[.6,2,.1]}])
    assert.throws(()=>one(extra));
  const stage = world();
  installComponent(stage,one().component);
  assert.throws(()=>installComponent(stage,one().component),/Duplicate/);
  const over = { ...world(),storey:{voids:[{floor:true,rect:[-.3,-.3,.3,.3]}]} };
  assert.throws(()=>installComponent(over,one().component),/opening/);
  assert.equal(over.prefabs.length,0);
});

test("serialized plan and cached room pool keep named components, marks and removable ids", t => {
  const plan = spatialPlan({
    rooms:[{ id:"west",kind:"office",rect:[-5,0,5,10],furnish:false,components:[spec] }],
    links:[{id:"entry",between:["west","outside"]}],
  },{category:"office"});
  const layout = planLayout(JSON.parse(JSON.stringify(plan)),{roomId:"west"});
  const create = ()=>buildSet(layout,{seed:66});
  const { world:stage,marks } = create();
  assert.deepEqual(marks.get("west__seat").stand,[0,5.78]);
  const dir = mkdtempSync(join(tmpdir(),"venue-components-"));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const file=join(dir,"pool.json"), stateFile=join(dir,"state.json");
  const ctx={world:stage,seed:66,add:item=>out.push(item)},out=[];
  dressingApi.component(ctx,{...spec,id:"stand",kind:"rail",at:[5,0,2]});
  const {pool}=loadOrMakePool(stage,{file,seed:66});
  const raw=JSON.parse(readFileSync(file));
  writeFileSync(file,JSON.stringify({...raw,pool:[...pool,...out]}));
  assert.equal(dressStage({world:stage,file,seed:66}).reused,true);
  assert.deepEqual(stage.components.map(x=>x.id),["west__seat","west__stand"]);
  writeFileSync(stateFile,JSON.stringify({remove:["west__stand"]}));
  const next=create().world;
  dressStage({world:next,file,stateFile,seed:66});
  assert.deepEqual(next.components.map(x=>x.id),["west__seat"]);
  assert.equal(one({room:"west"}).id,"west__seat");
  const second=compileComponent({...spec,room:"west_f1"},{rooms:{west_f1:room}},5);
  assert.equal(second.id,"west_f1__seat");
});
