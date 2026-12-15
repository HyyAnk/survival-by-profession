import test from "node:test";
import assert from "node:assert/strict";
import "../../channel/h3/engine/clips/index.js";
import { Vector3 } from "../../channel/h3/vendor/three.module.js";
import { compileSceneTracks, evalTrack, worldJoints } from "../../channel/h3/engine/motion-track.js";
import { dimsForRig } from "../../channel/h3/engine/motion-ik.js";
import { loadRigParts } from "./foot-fixture.mjs";
import { footAudit, shoeProbe } from "./foot-audit.mjs";

const claw = (await loadRigParts("claw")).claw.attributes.position;
const glass = {name:"glass",at:.7,source:[3.1,-.62]};
function stage({z=-.25, motion={}, leaf={}, sfx=[glass], height=1, items}={}) {
  const world = {prefabs:[
    {type:"wall_box",pos:[0,1.42,0],size:[.24,2.84,22],openings:[{x:-1.85,y:0,w:1.65,h:2.38}]},
    {type:"hinged_door",id:"hall",pos:[0,0,1.85],rotY:Math.PI/2,width:1.65,state:"closed",...leaf},
  ]};
  const dead = {motion:{start:{pos:[-3.1,z],yaw:-.6},segs:[{t0:0,clip:"z_idle"}],...motion}};
  const scene = {duration:13,actors:{dead},sfx,items};
  const cfg = {zombie:true,height};
  return compileSceneTracks(scene,[["dead",cfg]],()=>dimsForRig("d",cfg),null,world).get("dead");
}

// Project every rendered vertex on the surface normal, including the mirrored right hand.
function clearance(joints, side, thickness) {
  const { _F, _yaw, _dims } = joints;
  const axis = new Vector3(Math.cos(_yaw),0,Math.sin(_yaw))
    .applyQuaternion(_F["ha"+side+"Q"].clone().invert());
  if (side === "R") axis.x *= -1;
  const v = new Vector3();
  let extent = -Infinity;
  for (let i=0;i<claw.count;i++) extent = Math.max(extent,v.fromBufferAttribute(claw,i).dot(axis));
  return -thickness/2 - joints["ha"+side+"P"].x - extent*_dims.scale;
}

test("the nearer claw touches a solid leaf, drags down and releases without penetrating it",async()=>{
  for (const [z,side,thickness,height] of [[-.25,"L",.08,1],[3.95,"R",.12,1.04]]) {
    const track = stage({z,leaf:{thickness},height});
    const audit = footAudit(track,await shoeProbe());
    const marks = [];
    let prev;
    for (let i=180;i<390;i++) {
      const t=i/60, v=evalTrack(track,t), j=worldJoints(track,v);
      audit.sample(t,v,j);
      const gap = clearance(j,side,thickness);
      assert.ok(gap>=0,`${side} inside leaf at ${t}: ${gap}`);
      const reach = v.reaching["hand"+side];
      if (reach?.w===1) {
        assert.ok(gap<.002,`floating claw at ${t}: ${gap}`);
        assert.ok(reach.gap<.001);
        marks.push(j["ha"+side+"P"]);
      }
      const wrist = v.pose.q["wrist"+side];
      if (prev && reach) assert.ok(wrist.angleTo(prev)<.16,`wrist snap at ${t}`);
      prev=wrist;
    }
    assert.ok(marks.length>=60);
    assert.ok(marks[0].y-marks.at(-1).y>.20);
    assert.ok(marks.every(p=>Math.abs(p.z-marks[0].z)<.001));
    assert.deepEqual(audit.result.flags,[],JSON.stringify(audit.result.peaks));
    assert.deepEqual(evalTrack(track,7).reaching,{});
  }
});

test("the first movement releases the claw before the passage opens and replay stays deterministic",()=>{
  const leaf = {openAnim:{openStart:4.8,openDur:.86}};
  const tr=stage({leaf}), off=stage({leaf,motion:{scratch:false}});
  const contact=evalTrack(tr,4.6);
  assert.equal(contact.reaching.handL.w,1);
  assert.ok(evalTrack(tr,4.95).reaching.handL.w<.65);
  assert.deepEqual(evalTrack(tr,5.15),evalTrack(off,5.15));
  assert.ok(evalTrack(tr,9).root.x>2);
  assert.deepEqual(evalTrack(tr,4.6),contact);
  for (let i=0;i<600;i++) {
    const a=evalTrack(tr,i/60), b=evalTrack(off,i/60);
    assert.deepEqual(a.root,b.root);
    assert.deepEqual(a.feet,b.feet);
  }
});

test("a different noise interrupts the touch without moving the past or reviving the old goal",()=>{
  const tr=stage({sfx:[glass,{...glass,at:4.6,source:[-4,2]}]});
  assert.deepEqual(evalTrack(tr,4.5),evalTrack(stage(),4.5));
  assert.deepEqual(evalTrack(tr,4.95).reaching,{});
  assert.ok(evalTrack(tr,10).root.x < -3);
});

test("unsafe surfaces, a short wait, an unreachable leaf and opt-outs leave the hands alone",()=>{
  for (const opts of [{motion:{scratch:false}},{motion:{search:false}},{motion:{hearing:false}},
    {motion:{detour:false}},{height:.8},{sfx:[]},...[{state:"ajar"},{glass:true},{swing:"out"},
      {crowdBreak:{threshold:5}},{openAnim:{openStart:3.9,openDur:2}},{type:"gym_double_doors"}].map(leaf=>({leaf}))]) {
    const tr=stage(opts);
    for(let i=30;i<70;i++) assert.deepEqual(evalTrack(tr,i/10).reaching,{},JSON.stringify(opts));
  }
});

test("authored hand use keeps the ordinary wait and opening, including a later item transfer",()=>{
  const leaf = {openAnim:{openStart:5.3,openDur:.8}};
  const items = [{id:"cup",attach:[{t:4.6,actor:"dead",hand:"L"}]}];
  const tr=stage({leaf,items}), off=stage({leaf,motion:{scratch:false}});
  for (const t of [3.3,4,4.65,5.15,7,10]) assert.deepEqual(evalTrack(tr,t),evalTrack(off,t));
  assert.ok(evalTrack(tr,10).root.x>2);
});
