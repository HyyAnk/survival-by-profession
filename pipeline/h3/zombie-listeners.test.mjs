import test from "node:test";
import assert from "node:assert/strict";
import { posedTracks } from "./compile/cinematic-view.mjs";
import { evalTrack, rootAt, worldJoints } from "../../channel/h3/engine/motion-track.js";
import { footAudit, shoeProbe } from "./foot-audit.mjs";

const glass = {name:"glass-break",at:.7,source:[3.1,-.62],radius:14.5};
const opening = {openAnim:{openStart:5.34,openDur:.86}};
function stationary(track,t,context) {
  const start=rootAt(track,0), now=rootAt(track,t);
  assert.ok(Math.hypot(now.x-start.x,now.z-start.z)<.001,context);
}
function stage({source={},listener={},actor={},door=opening,sky,extra=[],sfx=[glass],
  order=["source","aisle","lobby"],reserve=false,lobbyPos=[-4.7,.7]}={}) {
  const world={sky,prefabs:[
    {type:"wall_box",pos:[0,1.42,0],size:[.24,2.84,22],openings:[{x:-1.85,y:0,w:1.65,h:2.38}]},
    {type:"hinged_door",id:"hall",pos:[0,0,1.85],rotY:Math.PI/2,width:1.65,state:"closed",...door},
    ...extra,
  ]};
  const idle=(pos,yaw,seed,options)=>({motion:{start:{pos,yaw},seed,segs:[{t0:0,clip:"z_idle"}],...options}});
  const roles={
    source:{...idle([-3.1,-.25],-.6,1.7,{scratchRadius:6,...source}),...actor},
    aisle:idle([-4.9,-1.6],-.86,3.4,listener),
    lobby:idle(lobbyPos,-1.5,5.1,listener),
  };
  const actors=Object.fromEntries(order.map(id=>[id,roles[id]]));
  const cast={actors:Object.fromEntries(order.map(id=>[id,{zombie:true,rig:"d"}]))};
  const crowds=reserve ? [{id:"extras",handoffs:[{actor:"aisle"}]}] : [];
  return posedTracks({actors,duration:12.5,sfx,crowds},cast,world);
}

test("a confirmed scrape turns named listeners before the first step and leaves the original goal private",async()=>{
  const tracks=stage({listener:{scratchRadius:6}}), quiet=stage({source:{scratchRadius:0}});
  const source=tracks.get("source"), probe=await shoeProbe();
  assert.equal(source.scratches.length,2);
  const t=source.scratches[0].t;
  for (const time of [t,t+.6,6.4,8,10])
    assert.deepEqual(evalTrack(source,time),evalTrack(quiet.get("source"),time));
  assert.ok(rootAt(source,10).x>2);
  for (const id of ["aisle","lobby"]) {
    const tr=tracks.get(id), start=rootAt(tr,0), turn=evalTrack(tr,t+.18);
    assert.deepEqual(evalTrack(tr,t-.05),evalTrack(quiet.get(id),t-.05));
    assert.equal(turn.expr,"dead_alert");
    stationary(tr,t+.18);
    assert.ok(rootAt(tr,t+.5).yaw>start.yaw+.25);
    assert.equal(evalTrack(tr,6).clip,"z_chase");
    const stop=rootAt(tr,10);
    assert.ok(stop.x<-.8 && stop.x>-1.1 && Math.abs(stop.z-1.85)>.65);
    assert.equal(tr.searches.length,1);
    assert.ok(Number.isFinite(tr.searches[0].doorYaw));
    assert.equal(tr.scratches,undefined);
    const audit=footAudit(tr,probe);
    for(let i=0;i<750;i++){
      const time=i/60, v=evalTrack(tr,time);
      audit.sample(time,v,worldJoints(tr,v));
    }
    assert.deepEqual(audit.result.flags,[]);
    assert.deepEqual(evalTrack(tr,t+.18),turn);
  }
});

test("the farther listener keeps its reserved landing even when the nearer one arrives first",()=>{
  for (const door of [opening,{}]) {
    const forward=stage({door}), reverse=stage({door,order:["lobby","aisle","source"]});
    const a=forward.get("aisle"), b=forward.get("lobby");
    assert.ok(a.searches[0].start>b.searches[0].start);
    assert.ok(rootAt(b,10).z-rootAt(a,10).z>1.4);
    for(const id of ["aisle","lobby"]) for(const t of [4.65,6.8,9.8])
      assert.deepEqual(rootAt(forward.get(id),t),rootAt(reverse.get(id),t));
  }
});

test("an early arrival leaves the later landing clear even without a search pose",()=>{
  const tracks=stage({listener:{search:false},lobbyPos:[-3.75,.75]});
  const a=tracks.get("aisle"), b=tracks.get("lobby");
  assert.equal(a.searches,undefined);
  assert.ok(b.segs.at(-1).t0<a.segs.at(-1).t0-.4);
  assert.ok(rootAt(b,10).z-rootAt(a,10).z>1.4);
});

test("missing contact, limited reach, storm, explicit opt-outs and reserved roles stay quiet",()=>{
  for (const options of [{source:{scratchRadius:undefined}},{source:{scratchRadius:0}},
    {source:{scratchRadius:3}},{source:{scratch:false}},{door:{glass:true}},{actor:{hideAt:4}},
    {door:{openAnim:{openStart:4.4,openDur:.8}}},{sky:{keys:[{t:2,weather:"storm"}]}},
    {listener:{hearScratches:false}},{listener:{hearing:false}},{listener:{stir:false}},
    {reserve:true},{sfx:[]}]) {
    const tr=stage(options).get("aisle");
    stationary(tr,9,JSON.stringify(options));
  }
  for (const hearScratches of ["false",0,null])
    assert.throws(()=>stage({listener:{hearScratches}}),/hearScratches/);
});

test("a cut stroke still attracts listeners, but a new direct cue can redirect them",()=>{
  const partial=stage({actor:{hideAt:4.6}});
  assert.equal(partial.get("source").scratches.length,1);
  assert.ok(rootAt(partial.get("aisle"),9).x>-1.1);
  const next={name:"call",at:6.2,source:[-5,-3],radius:4};
  const tr=stage({sfx:[glass,next]}).get("aisle");
  assert.ok(rootAt(tr,6.1).x>-4.2);
  assert.ok(rootAt(tr,10).z<-2);
  const direct=stage({sfx:[glass,next],listener:{hearScratches:false}}).get("aisle");
  stationary(direct,6.1);
  assert.ok(rootAt(direct,10).z<-2);
});

test("a direct pursuit or simultaneous personal cue wins over both scrapes",()=>{
  const stroke=stage().get("source").scratches[0].t;
  for (const at of [3.2,stroke]) {
    const sfx=[glass,{name:"call",at,source:[-5,-3],radius:1.6}];
    const active=stage({sfx}), silent=stage({sfx,source:{scratchRadius:0}});
    assert.equal(active.get("source").scratches.length,2);
    for (const time of [4.6,5.4,7,9])
      assert.deepEqual(evalTrack(active.get("aisle"),time),evalTrack(silent.get("aisle"),time));
    assert.ok(rootAt(active.get("aisle"),8).z<-2);
  }
});

test("a sealed partition or a passage closing before arrival cannot be crossed",()=>{
  const wall={type:"wall_box",pos:[-3.75,1.42,0],size:[.18,2.84,24]};
  const sideDoor={type:"hinged_door",id:"side",pos:[-3.75,0,0],width:6,rotY:Math.PI/2,state:"open"};
  const source={scratchRadius:18};
  for (const extra of [[wall],[{...wall,openings:[{x:0,y:0,w:6,h:2.38}]},
    {...sideDoor,openAnim:{openStart:0,closeStart:5.1,restAngle:0}}]]) {
    const tracks=stage({extra,source});
    assert.equal(tracks.get("source").scratches.length,2);
    stationary(tracks.get("aisle"),9);
  }
  const open=stage({source,extra:[{...wall,openings:[{x:0,y:0,w:6,h:2.38}]},sideDoor]});
  assert.ok(rootAt(open.get("aisle"),9).x>-1.1);
});
