import test from "node:test";
import assert from "node:assert/strict";
import { VERBS, STATE_CLIPS } from "../compile/lexicon.mjs";
import { postureSegment } from "../compile/postures.mjs";
import { prepareVenue } from "../../../channel/h3/engine/venue-actions.js";
import { groups,preview } from "./stages.mjs";
import { fixture } from "./fixture.mjs";

test("S3 prioritizes explicit cues and reports missing or unreachable supports",()=>{
  for(const [line,clip] of [["lies face down","lie_prone"],["sits cross-legged","ground_cross"],
      ["lying on her right side","lie_right"],["types at the desk","desk_type"]]) {
    assert.equal(VERBS.find(v=>v.re.test(line)).full,clip);
    assert.equal(STATE_CLIPS.find(v=>v.re.test(line)).full,clip);
  }
  assert.equal(STATE_CLIPS.find(v=>v.re.test("seated")).full,"sit_chair");
  assert.ok(postureSegment("bed_rise","",[0,0],{}).error);
  const bed={kind:"bed",at:[0,.47,0]};
  const roll=postureSegment("roll_left","roll onto your right side",[0,0],{},
    {clip:"lie_prone",support:bed,yaw:.8});
  assert.deepEqual(roll,{clip:"prone_to_right",support:bed,yaw:.8});
  const prefabs=[{type:"chair",pos:[0,0,0],seatH:.45},{type:"kit_item",item:"furniture",params:{variant:"desk"},pos:[0,0,.75],size:[1.3,.8,.84]}];
  const seg=postureSegment("desk_type","",[0,.3],{prefabs});
  assert.ok(Math.abs(seg.support.table.edge-.33)<1e-5);
  assert.equal(seg.support.at[1],.45);
  assert.ok(postureSegment("desk_type","",[0,0],{prefabs:prefabs.slice(0,1)}).error);
});
test("S3 uses the facing edge and usable width of a rotated table",()=>{
  const chair={type:"chair",pos:[0,0,0],seatH:.45};
  const table={type:"table",pos:[0,0,.95],size:[1.3,.78,.7],rotY:Math.PI/2};
  const match=()=>postureSegment("desk_type","",[0,0],{prefabs:[chair,table]});
  assert.ok(Math.abs(match().support.table.edge-.30)<1e-6);
  table.pos[0]=.24;
  assert.match(match().error,/out of reach/);
});
test("venue binds opt-in posture and leaves legacy data alone",()=>{
  const world={prefabs:[],components:[{id:"c",kind:"chair",at:[0,0,0],size:[.5,.9,.5],rotY:0,anchors:{seat:[0,.47,0]}},
    {id:"t",kind:"table",at:[0,0,.7],size:[1.3,.77,.8],rotY:0,anchors:{top:[0,.77,.7]}}]};
  const scene={duration:4,actors:{a:{motion:{start:{pos:[0,.4]}}}},venueActions:[{actor:"a",op:"sit",t0:0,t1:3,target:"c"}]};
  const run=()=>prepareVenue(world,scene).actors.a.motion.segs[0];
  assert.equal(run().clip,"sit_chair");
  Object.assign(scene.venueActions[0],{posture:"desk_write",table:"t",mood:"alert"});
  const s=run();
  assert.equal(s.mood,"alert");
  assert.ok(Math.abs(s.support.table.edge-.3)<1e-5);
  assert.equal(s.support.at[1],.47);
  const table=world.components[1];
  table.rotY=Math.PI/4;
  const expected=.7-.4*Math.SQRT2+.18;
  assert.ok(Math.abs(run().support.table.edge-expected)<1e-6);
  const prefabs=[{type:"chair",pos:[0,0,0],seatH:.47},
    {type:"table",pos:table.at,size:table.size,rotY:table.rotY}];
  const desk=postureSegment("desk_type","",[0,0],{prefabs});
  assert.ok(Math.abs(desk.support.table.edge-expected)<1e-6);
  table.at[0]=.95;
  assert.throws(run,/table outside seat/);
  scene.venueActions[0].posture="lie_left";
  assert.throws(run,/posture/);
});
test("all selectable clips mount independently with valid stage data",()=>{
  const names=groups.flatMap(g=>g[2].map(c=>c.name));
  assert.equal(new Set(names).size,98);
  for (const name of names) {
    const {scene}=preview([name,42,76,0,100,38].join(","));
    const play=fixture(null,null,scene.actors.you.motion);
    assert.ok(Number.isFinite(play(.45).j.headP.y),name);
  }
  assert.throws(()=>preview("unknown,42,76,0,100,38"));
  assert.throws(()=>preview("desk_type,75,76,0,100,38"));
});
