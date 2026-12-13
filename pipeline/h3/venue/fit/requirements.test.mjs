import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {extractRequirements} from "./requirements.mjs";

const sample=JSON.parse(readFileSync(new URL("./fixtures/script.json",import.meta.url)));
const scene=(n,text,extra={})=>({n,site:"A",place:"Hospital",lines:[{text,id:"l"+n}],...extra});
const group=text=>extractRequirements({scenes:[scene(1,text)]}).sites[0];
const value=(g,k)=>g.requirements.find(r=>r.kind===k)?.value;

test("ingest groups returning scenes and preserves the source ids for each constraint",()=>{
  const copy=structuredClone(sample);
  const data=extractRequirements(sample);
  assert.deepEqual(sample,copy);
  assert.deepEqual(extractRequirements(sample),data);
  const [hospital,mall,house,hotel,station]=data.sites;
  assert.deepEqual(hospital.scenes.map(s=>s.scene),[1,6]);
  assert.equal(hospital.timeline,"pilot");
  assert.equal(value(hospital,"revisit"),true);
  assert.deepEqual(value(hospital,"sightline"),{from:1,to:3});
  assert.equal(hospital.requirements.find(r=>r.kind==="sightline").source.line,"l1");
  assert.ok(hospital.requirements.some(r=>r.priority==="free"));
  assert.deepEqual(value(mall,"display"),{width:12,depth:8,height:4});
  assert.equal(value(mall,"clearance"),2);
  assert.equal(value(house,"hiddenBasement"),true);
  assert.equal(value(house,"floors"),undefined);
  assert.equal(value(hotel,"rooftopPool"),true);
  assert.equal(hotel.requirements.find(r=>r.kind==="camera").priority,"preferred");
  assert.equal(value(station,"interchange"),true);
  assert.equal(value(station,"continuous"),true);
  assert.deepEqual([...data.issues,...data.sites.flatMap(s=>s.issues)],[]);
});

test("human floor numbers are distinct from the number of storeys",()=>{
  const g=group("Đứng ở tầng 1 nhìn lên hành lang kính tầng 3.");
  assert.deepEqual(value(g,"sightline"),{from:1,to:3});
  assert.equal(value(g,"floors"),undefined);
  const h=group("Bệnh viện có 1 sảnh to có cầu thang và hành lang kính nhiều tầng.");
  assert.equal(value(h,"floors"),2);
  assert.ok(value(h,"visibleStairs") && value(h,"glazedGallery"));
  assert.deepEqual(h.issues.map(i=>i.kind),["roomSize"]);
  assert.equal(value(h,"atrium"),undefined);
  assert.deepEqual(value(group("In the lobby I see the glazed gallery on the third floor."),"sightline"),{from:1,to:3});
});

test("measurements are metric and vague models and negated cues do not silently pass",()=>{
  const g=group("Mô hình 12,5 x 8 m, lối đi rộng 2 m. Không có tầng hầm bí mật.");
  assert.deepEqual(value(g,"display"),{width:12.5,depth:8});
  assert.equal(value(g,"clearance"),2);
  assert.equal(value(g,"hiddenBasement"),undefined);
  assert.equal(value(group("No rooftop pool."),"rooftopPool"),undefined);
  assert.equal(group("A giant model.").issues[0].kind,"display");
  assert.deepEqual(group("A lobby.").issues,[]);
});

test("ambiguous and missing sites preserve findings without fabricating a binding",()=>{
  const bar={text:"DAY 2 · 10:00 · Mall"};
  const {sites,issues}=extractRequirements({building_map:[{place:"Mall",site:"a"},{place:"Mall",site:"b"}],
    scenes:[{n:1,bar,lines:[{text:"A model 2 × 1 m."}]},{n:2,place:"School"}]});
  assert.deepEqual(sites,[]);
  assert.deepEqual(issues.map(i=>i.code),["AMBIGUOUS_SITE","MISSING_SITE"]);
  assert.deepEqual(value(issues[0],"display"),{width:2,depth:1});
});

test("only incompatible hard features in the same story and place conflict",()=>{
  const requirement=(value,priority="required")=>[{kind:"atrium",value,priority}];
  const data=extractRequirements({scenes:[scene(1,"An atrium."),scene(2,"",{requirements:requirement(false)}),
    scene(3,"",{timeline:"alt",requirements:requirement(false)}),scene(4,"",{requirements:requirement(false,"free")})]});
  assert.equal(data.sites.length,2);
  assert.deepEqual(data.sites.flatMap(g=>g.issues).map(i=>i.code),["CONFLICT"]);
  assert.throws(()=>extractRequirements({scenes:[scene(1,"",{requirements:[{kind:"display",value:{width:0,depth:2}}]})]}),/Invalid venue requirement/);
  assert.throws(()=>extractRequirements({scenes:[scene(1,""),scene(1,"")]}),/duplicate/);
});

test("structured H3 stage references form actor routes and excluded material is skipped",()=>{
  const data=extractRequirements({front:{building_map:[{place:"The station",site:"A"}]},
    h3:{stage:[{scene:1,clauses:[{rel:"from",kind:"mark",ref:"A",who_id:"you"},{rel:"to",kind:"door",ref:"B",who_id:"you"}]}]},
    lines:[{kind:"bar",scene:1,text:"DAY 1 · 1:00 · STATION"},{kind:"held",scene:1,text:"Rooftop pool."},
      {kind:"cast",scene:1,id:"cast",stage:"Wide shot."},{kind:"bar",scene:2,recap:true,text:"Previously"}]});
  assert.equal(data.sites.length,1);
  assert.deepEqual(data.issues,[]);
  assert.deepEqual(value(data.sites[0],"route"),{from:"A",to:"B",actor:"you"});
  assert.equal(value(data.sites[0],"camera"),"wide");
  assert.equal(value(data.sites[0],"rooftopPool"),undefined);
});
