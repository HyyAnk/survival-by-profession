import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {program} from "../../compile/venues/hospital.mjs";
import {spatialPlan} from "../site-plan.mjs";
import {boundStage} from "./bound-stage.mjs";
import {bounds,crowdPositions,distance} from "./rehearsal-space.mjs";
import {pilotCases} from "./pilot2.mjs";

const fixture=name=>JSON.parse(fs.readFileSync(new URL("./fixtures/"+name+".json",import.meta.url)));

test("Pilot 2 rejects six incompatible controls and binds all seven visits from two episodes",t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),"h3-pilot2-"));
  t.after(()=>fs.rmSync(dir,{force:true,recursive:true}));
  const episode=fixture("script"),later=fixture("return");
  const plan=spatialPlan(program,{site:"ALD-hospital",category:"hospital",venueId:"hospital",shell:null});
  plan.shell={door:[0,0,0],floors:8,height:36,poly:[[-24,0],[24,0],[24,48],[-24,48]]};
  const {report}=pilotCases(dir,plan,episode,later);
  assert.equal(report.controls.length,6);
  assert.ok(report.controls.every(c=>c.rejected.length));
  assert.deepEqual(report.returns.map(r=>r.scene),[1,6,11]);
  const cellar=boundStage(dir,episode,3),pool=boundStage(dir,episode,4);
  assert.ok(cellar.proof.cameras[0].targets.every(p=>p[1]<0));
  assert.ok(pool.proof.cameras[0].targets.every(p=>p[1]>report.pool.water.p[1]));
  const hub=boundStage(dir,episode,5), {poses}=hub.proof.cameras[0];
  assert.equal(hub.scene.duration,hub.proof.routes[0].seconds);
  for (const [i,p] of poses.entries()) {
    assert.ok(distance(p.pos,p.look)>1,"gaze collapsed near a landing");
    if (i) assert.ok(p.t>poses[i-1].t);
  }
  const firstLanding=poses.find(p=>p.t>=27.5);
  assert.ok(firstLanding.look[0]<firstLanding.pos[0]-1,"turn before the end wall");
  const secondLanding=poses.find(p=>p.t>=40);
  assert.ok(secondLanding.look[0]>secondLanding.pos[0]+1,"turn back towards the platform");
});

test("crowd capacity excludes the full track bed even with space between rails",()=>{
  const room={box:[[-4,0,0],[4,3,8]]};
  const boxes=bounds([{id:"slab",kind:"floor",p:[0,-.1,4],s:[8,.2,8],walkable:true},
    {id:"edge",kind:"platform_edge",p:[1,.04,4],s:[.18,.08,8]}]);
  const marks=crowdPositions(boxes,room,200,[]);
  assert.ok(marks.length>0 && marks.every(([x])=>x+.27<.91));
});
