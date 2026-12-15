import test from "node:test";
import assert from "node:assert/strict";
import "../../channel/h3/engine/clips/index.js";
import { compileCrowds } from "../../channel/h3/engine/crowd-sim.js";
import { compileSceneTracks, evalTrack, rootAt, worldJoints } from "../../channel/h3/engine/motion-track.js";
import { dimsForRig } from "../../channel/h3/engine/motion-ik.js";
import { footAudit, shoeProbe } from "./foot-audit.mjs";

const noise = { name:"glass-break", at:.5, source:[6,0], radius:35 };
const hole = (z, w=1.45) => ({x:-z,y:0,w,h:2.4});
const wall = (x,...openings) => ({type:"wall_box",pos:[x,1.5,0],size:[.2,3,14],openings});
const door = {id:"door",type:"hinged_door",rotY:Math.PI/2,pos:[3,0,2],width:1.45};
function sceneAt(prefabs, {sfx=[noise], motion={}, group={}}={}) {
  const world = {prefabs};
  const dead = {motion:{start:{pos:[0,0],yaw:0},segs:[{t0:0,clip:"z_idle"}],...motion}};
  const crowds = [{id:"bay",members:[{pos:[0,0],yaw:0}],...group}];
  const scene = {duration:14,actors:{dead},crowds,sfx};
  const track = compileSceneTracks(scene,[["dead",{zombie:true}]],()=>dimsForRig("d"),null,world).get("dead");
  const sim = compileCrowds({sceneSpec:scene,world});
  return {track, actor:t=>rootAt(track,t), crowd:t=>sim.evalMember(0,t), doorState:sim.doorState};
}

function checkCrossing(read, x, z, w=1.45) {
  let crossed=false;
  for (let frame=0;frame<=600;frame++) {
    const p=read(frame/60);
    if (Math.abs(p.x-x)>.11) continue;
    crossed=true;
    assert.ok(Math.abs(p.z-z)<w/2-.20,`jamb at x=${x}, z=${p.z}, frame=${frame}`);
  }
  assert.ok(crossed);
}

test("an offset doorway separates the initial gaze from travel and preserves support through both bends",async()=>{
  const {track,actor,crowd}=sceneAt([wall(3,hole(2))]);
  const audit=footAudit(track,await shoeProbe()), rewind=evalTrack(track,3.15);
  const first=crowd(1.12);
  assert.ok(first.attention.yaw>0 && first.yaw<1.2);
  assert.ok(evalTrack(track,1.13).pose.q.headRot.y>.15);
  for (let frame=0;frame<390;frame++) {
    const t=frame/60, v=evalTrack(track,t);
    audit.sample(t,v,worldJoints(track,v));
  }
  assert.deepEqual(audit.result.flags,[],JSON.stringify(audit.result.peaks));
  for (const sample of [actor,crowd]) {
    checkCrossing(sample,3,2);
    assert.ok(Math.hypot(sample(8).x-6,sample(8).z)<.55);
  }
  assert.equal(evalTrack(track,6).expr,"dead_alert");
  assert.ok(crowd(6.5).attention.weight>.5);
  assert.deepEqual(evalTrack(track,3.15),rewind);
  assert.deepEqual(crowd(1.12),first);
});

test("two offset partitions require successive turns in opposite directions",()=>{
  const {actor,crowd}=sceneAt([wall(2,hole(1.4)),wall(4,hole(-1.4))]);
  for (const sample of [actor,crowd]) {
    checkCrossing(sample,2,1.4);
    checkCrossing(sample,4,-1.4);
    assert.ok(sample(10).x>5.4);
  }
});

test("a closed shortcut gives way to the other doorway, and an already open door admits passage",()=>{
  const split=wall(3,hole(2),hole(-2.5));
  const closing={...door,openAnim:{openStart:0,openDur:.3,closeStart:1.9}};
  for (const [leaf,z] of [[door,-2.5],[{...door,openAt:.3},2],[closing,-2.5]]) {
    const {actor,crowd}=sceneAt([split,leaf]);
    for (const sample of [actor,crowd]) checkCrossing(sample,3,z);
  }
});

test("sealed, low and narrow openings never lead through the partition",()=>{
  for (const set of [[wall(3)],[wall(3,hole(2)),door],[wall(3,{...hole(0),h:1})],
    [wall(3,{...hole(0),y:.85})],[wall(3,hole(0,.32))]]) {
    const {actor,crowd}=sceneAt(set);
    for (const sample of [actor,crowd]) for (let i=0;i<=140;i++)
      assert.ok(sample(i/10).x<3,JSON.stringify(set));
  }
});

test("a solid desk can be skirted, including when the sound itself is on a solid surface",()=>{
  const desk={type:"booking_desk",id:"desk",pos:[3,0,0],width:1.5,depth:1.6};
  for (const set of [[desk],[desk,wall(6)]]) {
    const {actor,crowd}=sceneAt(set);
    for (const sample of [actor,crowd]) {
      for (let i=0;i<480;i++) {
        const p=sample(i/60);
        if (Math.abs(p.x-3)<.75) assert.ok(Math.abs(p.z)>1);
      }
      assert.ok(sample(8).x>4.8 && sample(8).x<6);
    }
  }
});

test("a new sound during the crossing replaces the remaining route and the old search",()=>{
  const set=[wall(3,hole(2))], reference=sceneAt(set);
  const changed=sceneAt(set,{sfx:[noise,{...noise,at:3.25,source:[.1,3.2]}]});
  for (const role of ["actor","crowd"]) {
    const sample=changed[role];
    assert.ok(Math.abs(sample(2.4).x-reference[role](2.4).x)<.002);
    assert.ok(Math.hypot(sample(11).x-.1,sample(11).z-3.2)<.6);
    for (let f=175;f<325;f++) {
      const p=sample(f/60), q=sample((f+1)/60);
      assert.ok(Math.hypot(q.x-p.x,q.z-p.z)<.08);
    }
  }
});

test("straight paths and explicit opt-outs retain their timing",()=>{
  const direct=sceneAt([]), old=sceneAt([],{motion:{detour:false},group:{detour:false}});
  for (const t of [.7,1.5,3,6,9]) {
    assert.deepEqual(direct.actor(t),old.actor(t));
    assert.deepEqual(direct.crowd(t),old.crowd(t));
  }
  const set=[wall(3,hole(2))];
  assert.ok(sceneAt(set,{motion:{detour:false}}).actor(8).x<3);
  const reserved=sceneAt(set,{motion:{segs:[{t0:0,clip:"z_idle"},{t0:2,clip:"z_chase",to:[0,5],arrive:6}]},
    group:{targets:[{t:0,to:[0,5]}]}});
  for (const sample of [reserved.actor,reserved.crowd]) assert.ok(Math.abs(sample(6).x)<.01);
});

const delayed = {openStart:4,openDur:.8};
const gateScene = (leaf,opts) => sceneAt([wall(3,hole(2)),{...door,...leaf}],opts);

test("one noise leads to a planted wait, a second turn at full opening and a final search",async()=>{
  const {actor,crowd,track}=gateScene({openAnim:delayed});
  const closed=gateScene({state:"closed"});
  const audit=footAudit(track,await shoeProbe());
  const waiting=evalTrack(track,4.3), listening=crowd(4.3);
  assert.equal(waiting.expr,"dead_alert");
  assert.ok(listening.attention.weight>.7);
  for (const [sample,reference] of [[actor,closed.actor],[crowd,closed.crowd]]) {
    for(const t of [1.2,2.4,3.6,4.3,4.7]) assert.deepEqual(sample(t),reference(t));
    assert.ok(sample(4.7).x<2.35 && Math.abs(sample(4.7).z-2)<.3);
    assert.ok(Math.abs(sample(4.7).x-sample(3.7).x)<.015);
    checkCrossing(sample,3,2);
    assert.ok(Math.hypot(sample(10).x-6,sample(10).z)<.55);
  }
  for (let i=0;i<=600;i++) {
    const t=i/60, v=evalTrack(track,t);
    audit.sample(t,v,worldJoints(track,v));
  }
  assert.deepEqual(audit.result.flags,[],JSON.stringify(audit.result.peaks));
  assert.equal(evalTrack(track,9).expr,"dead_alert");
  assert.ok(crowd(9.3).attention.weight>.5);
  assert.deepEqual(evalTrack(track,4.3),waiting);
  assert.deepEqual(crowd(4.3),listening);
});

test("a crack, a fleeting opening or a late door cannot revive an expired sound",()=>{
  for (const leaf of [{openAt:9},{openAnim:{...delayed,openAngle:.35}},
      {openAnim:{...delayed,closeStart:5.1}},{openAnim:{openStart:0,openDur:.25,closeStart:1.9}}]) {
    const {actor,crowd,track}=gateScene(leaf);
    for (const sample of [actor,crowd]) for(let i=0;i<=130;i++) assert.ok(sample(i/10).x<2.7);
    assert.equal(crowd(12).attention,null);
    assert.notEqual(evalTrack(track,12).expr,"dead_alert");
  }
});

test("an intervening sound wins even on the opening tick, and repeated knocks do not extend the wait",()=>{
  for (const at of [3.9,4.8]) {
    const {actor,crowd}=gateScene({openAnim:delayed},{sfx:[noise,{...noise,at,source:[-.5,3]}]});
    for (const sample of [actor,crowd]) {
      assert.ok(Math.hypot(sample(10).x+.5,sample(10).z-3)<.6);
      for(let i=0;i<110;i++) assert.ok(sample(i/10).x<2.7);
    }
  }
  const repeated=gateScene({openAt:8},{sfx:[noise,{...noise,at:4},{...noise,at:5.5}]});
  for (const sample of [repeated.actor,repeated.crowd]) assert.ok(sample(12).x<2.7);
});

test("reopening, a scheduled break and a double door release both listeners without an extra cue",()=>{
  const venueDoors=[{op:"open",t0:1,t1:1.6},{op:"close",t0:1.9,t1:2.4},{op:"open",t0:4,t1:4.8}];
  for(const leaf of [{venueDoors},{breakAt:4.8},{type:"gym_double_doors",openAnim:delayed}]) {
    const {actor,crowd}=gateScene(leaf);
    for(const sample of [actor,crowd]) {
      assert.ok(sample(4.7).x<2.4);
      assert.ok(sample(10).x>5.4);
    }
  }
});

test("pressure still reaches a breakable door and the solver releases the crowd after it breaks",()=>{
  const {crowd,doorState}=gateScene({crowdBreak:{threshold:.01,hold:.5}});
  const broken=doorState("door",10).brokenAt;
  assert.ok(broken>2 && broken<6);
  assert.ok(crowd(broken-.1).x<3);
  assert.ok(crowd(10).x>5.4);
  assert.equal(doorState("door",1).broken,false);
});

test("silent openings do not attract listeners, and disabled searches still expire",()=>{
  const silent=gateScene({openAnim:delayed},{sfx:[]});
  for(const sample of [silent.actor,silent.crowd]) assert.equal(sample(11).x,0);
  for(const openAt of [4.8,9]) {
    const {actor,crowd}=gateScene({openAt},{motion:{search:false},group:{search:false}});
    assert.equal(crowd(4).attention,null);
    for(const sample of [actor,crowd]) assert.equal(sample(11).x>5,openAt<5);
  }
});
