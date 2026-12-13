import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import * as THREE from "../../../../channel/h3/vendor/three.module.js";
import {buildWorldPrefabs} from "../../../../channel/h3/engine/prefabs.js";
import {planIssues} from "../gates.mjs";
import {extractRequirements} from "./requirements.mjs";
import {generateVariant,generateVariants} from "./variants.mjs";

const report=extractRequirements(JSON.parse(readFileSync(new URL("./fixtures/script.json",import.meta.url))));
const [hospital,mall]=report.sites;
// Entrance and concave shell from the ALD-hospital Pilot check. No local episode tree needed.
const basePlan={site:hospital.site,venueId:hospital.venueId,shell:{source:"atlas",lot:"ALD-N20-1444",door:[0,0,0],
  poly:[[16,6.56],[-48.24,59.12],[-49.99,55.39],[-50.35,-5.05],[6.5,-5.05],[6.86,-1.46]]}};
const suite=generateVariants(report,[basePlan]);

test("all modules produce H3 meshes, reachable plans and no unearned rehearsal results",()=>{
  assert.deepEqual(suite.issues,[]);
  assert.equal(suite.candidates.length,5);
  for (const {plan,blockout} of suite.candidates) {
    assert.deepEqual(planIssues(plan),[]);
    const ctx={scene:new THREE.Scene(),toonMat:p=>new THREE.MeshBasicMaterial(p),
      clearGlassMat:new THREE.MeshBasicMaterial({transparent:true,opacity:.2})};
    const {built}=buildWorldPrefabs(ctx,blockout.prefabs);
    assert.equal(built.length,blockout.prefabs.length);
    assert.ok(ctx.scene.children[0].children.length>5);
  }
  for (const group of suite.comparison.sites) for (const s of group.candidates[0].scenes) {
    for (const check of s.checks.filter(c=>c.priority==="required" && c.status!=="pass"))
      assert.ok(check.status==="unknown" && (check.rehearsal || check.resolution==="continuity"));
  }
});

test("the mapped alternative preserves the street threshold and fits clear interior dimensions",()=>{
  const before=structuredClone(basePlan);
  const c=generateVariant(hospital,{basePlan});
  assert.deepEqual(before,basePlan);
  assert.deepEqual(c,suite.candidates[0]);
  assert.equal(c.mode,"replacement");
  assert.deepEqual(c.blockout.entrance.point,basePlan.shell.door);
  assert.equal(c.plan.floors.length,5);
  assert.ok(c.plan.size[0]-.32>=18 && c.plan.size[1]-.32>=14);
  assert.ok(c.blockout.prefabs.some(p=>p.type==="window_frame" && p.clear));
  assert.ok(c.blockout.views[3]);
  assert.equal(c.blockout.openings.length,4);
  assert.notEqual(c.plan.shell,basePlan.shell);
});

test("every flight reaches a real landing and leaves headroom under successive flights",()=>{
  for (const {blockout:{boxes,routes}} of suite.candidates) for (const route of routes.filter(r=>r.via==="stairs")) {
    for (const [i,[x,y,z]] of route.points.entries()) {
      const nearby=boxes.filter(b=>Math.abs(b.p[0]-x)<b.s[0]/2+.28 && Math.abs(b.p[2]-z)<b.s[2]/2+.28);
      assert.ok(nearby.some(b=>b.walkable && Math.abs(b.p[1]+b.s[1]/2-y)<.001),route.to+" "+i);
      const hit=nearby.find(b=>b.p[1]-b.s[1]/2<y+1.9 && b.p[1]+b.s[1]/2>y+.38);
      assert.ok(!hit,route.to+" "+i+" "+hit?.id);
    }
  }
});

test("changing the model changes camera allowance and version, with no name-based dispatch",()=>{
  const g=structuredClone(mall);
  g.site="test-hall"; g.venueId="hall";
  g.requirements.find(r=>r.kind==="display").value.width=14;
  const c=generateVariant(g), initial=suite.candidates[1];
  assert.ok(c.blockout.display.orbitRadius>initial.blockout.display.orbitRadius);
  assert.ok(c.plan.size[0]/2>c.blockout.display.orbitRadius+1);
  assert.notEqual(c.version,initial.version);
  assert.equal(c.blockout.display.clearance,2);
  const [, ,cellar,roof,transfer]=suite.candidates;
  assert.equal(cellar.blockout.hatch.open,true);
  assert.equal(cellar.plan.floors[0].level,-1);
  assert.equal(roof.blockout.pool.level,roof.plan.floors.at(-1).level);
  assert.ok(roof.blockout.boxes.some(b=>b.kind==="parapet"));
  assert.equal(transfer.blockout.platforms.length,2);
});

test("incompatible shells and unknown dimensions never relocate a site",()=>{
  assert.throws(()=>generateVariant(hospital),/matching shell/);
  assert.throws(()=>generateVariant(hospital,{basePlan:{...basePlan,site:"other"}}),/mismatch/);
  assert.throws(()=>generateVariant(hospital,{shell:{...basePlan.shell,floors:4}}),/exceed/);
  assert.throws(()=>generateVariant(mall,{shell:{poly:[[-9,0],[9,0],[9,20],[-9,20]]}}),/No footprint/);
  const missing=structuredClone(mall);
  delete missing.requirements.find(r=>r.kind==="display").value.height;
  assert.throws(()=>generateVariant(missing),/height/);
  const partial=generateVariants(report);
  assert.equal(partial.candidates.length,4);
  assert.equal(partial.issues[0].site,hospital.site);
});
