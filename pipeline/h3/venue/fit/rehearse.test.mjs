import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {extractRequirements} from "./requirements.mjs";
import {generateVariants} from "./variants.mjs";
import {rehearse} from "./rehearse.mjs";
import {collision} from "./rehearsal-walk.mjs";

const report=extractRequirements(JSON.parse(readFileSync(new URL("./fixtures/script.json",import.meta.url))));
const {candidates}=generateVariants(report,[{site:report.sites[0].site,shell:{door:[0,0,0],
  poly:[[16,6.56],[-48.24,59.12],[-49.99,55.39],[-50.35,-5.05],[6.5,-5.05],[6.86,-1.46]]}}]);
function probe(index,edit,options={}) {
  const group=structuredClone(report.sites[index]), c=structuredClone(candidates[index]);
  edit?.(c.blockout,group);
  const data=rehearse({...report,sites:[group]},[c],{scenes:{[index+1]:options}});
  return data.sites[0].candidates[0].scenes[0];
}

test("rehearses the five measured volumes while leaving the return to the continuity pass",()=>{
  const copy=structuredClone(candidates);
  const r=rehearse(report,candidates);
  assert.equal(r.rehearsed,true);
  assert.equal(r.ready,false);
  assert.deepEqual(copy,candidates);
  const [lobby,mall,home,hotel,hub]=r.sites.map(s=>s.candidates[0].scenes[0].proof);
  assert.equal(lobby.sightlines[0].bidirectional,true);
  assert.ok(lobby.sightlines[0].panes.length);
  assert.equal(lobby.cameras[0].subjects.length,2);
  assert.ok(lobby.routes[0].seconds>20);
  assert.ok(mall.cameras.find(c=>c.kind==="orbit").poses.length>100);
  assert.equal(mall.perimeter.length,5);
  assert.ok(home.routes[0].points.at(-1)[1]<0);
  assert.ok(hotel.routes[0].points.at(-1)[1]>0);
  assert.equal(hub.routes.length,2);
  assert.ok(hub.cameras[0].poses.at(-1).pos[1]>hub.cameras[0].poses[0].pos[1]);
  const revisit=r.sites[0].candidates[0].scenes[1].checks.find(c=>c.kind==="revisit");
  assert.equal(revisit.status,"unknown");
});

test("opaque obstructions, missing glass and a narrow lens cannot certify the gallery shot",()=>{
  const opaque=probe(0,b=>b.boxes.push({id:"blind",kind:"wall",p:[b.views[1][0],5.23,8.2],s:[2,3,.025]}));
  assert.match(opaque.proof.sightlines[0].issue,/blind/);
  assert.equal(opaque.status,"fail");
  assert.equal(probe(0,b=>b.boxes=b.boxes.filter(box=>box.kind!=="glass")).status,"fail");
  assert.equal(probe(0,null,{fov:9}).status,"fail");
});

test("missing tread, head strike and too short a take block access",()=>{
  const missing=probe(0,b=>b.boxes.splice(b.boxes.findIndex(v=>v.kind==="tread")+5,1));
  assert.match(missing.proof.issues[0],/support/);
  const low=probe(0,b=>{
    const [x,y,z]=b.routes[1].points[9];
    b.boxes.push({id:"duct",kind:"beam",p:[x,y+1.7,z],s:[1,.1,1]});
  });
  assert.match(low.proof.issues[0],/duct/);
  assert.equal(probe(0,null,{seconds:1}).status,"fail");
  assert.equal(probe(2,b=>b.hatch.open=false).status,"fail");
  assert.equal(probe(3,b=>b.routes.pop()).status,"fail");
});

test("display projection needs physical setback, route clearance and unobstructed views",()=>{
  assert.equal(probe(1,b=>b.display.orbitRadius=4).status,"fail");
  assert.equal(probe(1,null,{aspect:.5}).status,"fail");
  const column=probe(1,b=>b.boxes.push({id:"column",kind:"column",p:[7,2,b.display.p[2]],s:[.3,4,.3]}));
  assert.equal(column.status,"fail");
  assert.match(column.proof.issues[0],/column/);
  assert.match(column.proof.cameras[0].issue,/column/);
});

test("overlapping schedules collide even between waypoints, standing capacity excludes the track",()=>{
  assert.equal(probe(4,b=>delete b.platforms).status,"fail");
  assert.equal(probe(4,null,{starts:{follower:0}}).status,"fail");
  const path=(a,b)=>({points:[a,b],times:[0,1]});
  assert.equal(collision(path([0,0,0],[2,0,0]),path([1,0,-1],[1,0,1])).time,.5);
  for (const count of [20,900]) {
    const result=probe(4,(_,group)=>group.requirements.push({id:"people",kind:"crowd",priority:"required",
      value:count,source:{scene:5}}));
    assert.equal(result.status,count===20?"pass":"fail");
  }
});

test("unverified requirements stay unresolved and structural failure survives a successful walk",()=>{
  const unknown=probe(0,(_,g)=>g.requirements.push({id:"move",kind:"action",value:"fly",priority:"required",source:{scene:1}}));
  assert.equal(unknown.status,"unknown");
  const larger=probe(0,(_,g)=>g.requirements.find(n=>n.kind==="roomSize").value.width=40);
  assert.equal(larger.status,"fail");
  assert.equal(larger.checks.find(c=>c.kind==="roomSize").resolution,"variant");
});
