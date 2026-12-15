import assert from "node:assert/strict";
import test from "node:test";
import { installRigAssets } from "../../headless-rig.mjs";
import { Group, MathUtils, Vector3 } from "../../../../channel/h3/vendor/three.module.js";
import { createFigure3 } from "../../../../channel/h3/engine/rig3.js";
import { clipCatalog, getClip } from "../../../../channel/h3/engine/clips/index.js";
import { sampleClip, clipTag } from "../../../../channel/h3/engine/motion.js";
import { applyTrackResult } from "../../../../channel/h3/engine/motion-track.js";
import { wristComfort } from "../../../../channel/h3/engine/wrist-comfort.js";
import { wristBend } from "../../../../channel/h3/engine/prop-wrist.js";
import { FIST } from "../../../../channel/h3/engine/item-hands.js";

let restore;
test.before(async()=>{restore=await installRigAssets(["fist","claw","hand"]);});
test.after(()=>restore?.());

const degrees=q=>wristBend(q)*180/Math.PI;
const root={x:.87,y:0,z:-1,yaw:1.25};
function setPose(fig,clip,u) {
  applyTrackResult(fig,{root,pose:sampleClip(clip,u)});
  fig.setHands(clipTag(clip.hands,u));
  fig.root.updateMatrixWorld(true);
}

function fixture({cfg={},groupedHands=true,scene={},state,occupied=false,dead=false,prefabsById}={}) {
  const fig=createFigure3(cfg,{cinematic:true,groupedHands});
  const seg={t0:0};
  const track={segs:[seg],reach:[]};
  const entry={kitId:"hammer",item:{params:{variant:"claw"}},
    active:{mode:"hand",actor:"a",hand:"R",state},wrapper:new Group()};
  const solve=wristComfort({figures:new Map([["a",fig]]),motionTracks:new Map([["a",track]]),
    scene,prefabsById,turns:{isDead:()=>dead},wave7Items:{entries:state?[entry]:[]}},()=>occupied);
  return {fig,seg,track,solve,entry};
}

test("the living rig relaxes unoccupied poses regardless of their hand shape tag",t=>{
  const {fig,seg,solve}=fixture();
  let count=0,peak=0;
  for(const clip of clipCatalog().filter(c=>!c.zombie)) {
    seg.clip=getClip(clip.name);
    for(const u of [.15,.3,.5,.7,.85]) {
      setPose(fig,seg.clip,u);
      const before=[fig.handL,fig.handR].map(w=>degrees(w.quaternion));
      if(Math.max(...before)<=75) continue;
      const shapes=fig.getHands();
      solve(u);
      assert.deepEqual(fig.getHands(),shapes);
      const after=[fig.handL,fig.handR].map(w=>degrees(w.quaternion));
      assert.ok(Math.max(...after)<70,JSON.stringify({clip:clip.name,shapes,before,after}));
      peak=Math.max(...after,peak);
      count++;
    }
  }
  assert.ok(count>0);
  t.diagnostic(JSON.stringify({posesAbove75:count,maximumAfter:peak}));
});

test("the post-placement correction keeps the grip centre and axis on a moving round prop",t=>{
  let maxGap=0, maxAngle=0, n=0;
  for(const height of [.88,1,1.15]) {
    const {fig,seg,solve}=fixture({cfg:{height},occupied:true,state:{hand:"R"}});
    const hand=fig.handR;
    const point=()=>hand.localToWorld(new Vector3(...FIST.R));
    const axis=()=>new Vector3(0,0,1).transformDirection(hand.matrixWorld);
    for(const name of ["hammer_nail","hammer_nail_high"]) {
      seg.clip=getClip(name);
      let replay;
      for(const i of [...Array.from({length:61},(_,i)=>i),17]) {
        const u=i/60;
        setPose(fig,seg.clip,u);
        const old=point(),normal=axis(),oldAngle=degrees(hand.quaternion);
        solve(u);
        const angle=degrees(hand.quaternion);
        const amount=MathUtils.smoothstep(oldAngle*Math.PI/180,1.04,1.8);
        const centre=new Vector3(...FIST.R).lerp(new Vector3(.043,-.058,0),amount);
        const gap=old.distanceTo(hand.localToWorld(centre));
        maxGap=Math.max(maxGap,gap);
        maxAngle=Math.max(maxAngle,angle);
        assert.ok(gap<.0002 && normal.dot(axis())>.99999,name+" "+u);
        assert.ok(angle<=oldAngle+.001 && angle<75,name+" "+u+" "+angle);
        if(i===17) {
          if(replay) assert.deepEqual(hand.matrixWorld.elements,replay);
          replay=hand.matrixWorld.elements.slice();
        }
        n++;
      }
    }
  }
  t.diagnostic(JSON.stringify({samples:n,maxGap,maxAngle}));
});

test("a carried grip clears the lower slat without slipping or affecting a hidden slat",()=>{
  const mesh=new Group();
  new Group().add(mesh);
  const board={mesh,spec:{len:1.5,bh:.3,bt:.03}};
  const prefabsById=new Map([["window",{layout:{boards:[board.spec]},boards:[board]}]]);
  const {fig,seg,entry,solve}=fixture({occupied:true,state:{hand:"R"},prefabsById});
  seg.clip=getClip("hammer_nail_high");
  const wrist=fig.handR;
  function sample(visible) {
    setPose(fig,seg.clip,.4);
    const from=wrist.getWorldPosition(new Vector3());
    entry.wrapper.position.copy(from).add(new Vector3(.02,-.04,.015));
    entry.wrapper.quaternion.identity();
    entry.active.pos=entry.wrapper.position.clone();
    entry.active.quat=entry.wrapper.quaternion.clone();
    const normal=fig.root.position.clone().sub(from).setY(0).normalize();
    mesh.position.copy(from).addScaledVector(normal,.015);
    mesh.quaternion.setFromUnitVectors(new Vector3(0,0,1),normal);
    mesh.visible=visible;
    mesh.updateMatrixWorld(true);
    solve(.4);
    assert.deepEqual(entry.active.pos,entry.wrapper.position);
    assert.ok(entry.active.quat.equals(entry.wrapper.quaternion));
    const at=wrist.getWorldPosition(new Vector3());
    const offset=entry.wrapper.position.clone().sub(at).applyQuaternion(entry.wrapper.quaternion.clone().invert());
    return {at,offset,delta:entry.wrapper.position.clone().sub(from).sub(new Vector3(.02,-.04,.015))};
  }
  const baseline=sample(false);
  assert.ok(baseline.delta.length()<1e-6);
  const after=sample(true);
  assert.ok(after.delta.length()>.01);
  assert.ok(after.offset.distanceTo(baseline.offset)<1e-6);
  const p=new Vector3();
  for(const part of fig.handShape("R","grip").children) {
    for(let i=0;i<part.geometry.attributes.position.count;i++) {
      part.getVertexPosition(i,p).applyMatrix4(part.matrixWorld);
      mesh.worldToLocal(p);
      if(Math.abs(p.y)<.15) assert.ok(p.z>=.015-1e-5);
    }
  }
  sample(false);
  assert.deepEqual(sample(true),after);
});

test("an early repair attachment can relax during the previous hold, a plank cannot",()=>{
  const {fig,seg,entry,solve}=fixture({occupied:true,state:{hand:"R"}});
  seg.clip=getClip("hold_board");
  setPose(fig,getClip("hammer_nail"),.35);
  const before=degrees(fig.handR.quaternion);
  entry.kitId="plank";
  solve(.35);
  assert.equal(degrees(fig.handR.quaternion),before);
  entry.kitId="hammer";
  solve(.35);
  assert.ok(degrees(fig.handR.quaternion)<before);
});

test("explicit holds, occupied hands, individual wrist keys and classic or dead actors are preserved",()=>{
  const cases=[{occupied:true},{dead:true},{groupedHands:false},{cfg:{zombie:true}},
    {scene:{ik:[{t0:0,t1:1,side:"R",actor:"a"}]}},
    {scene:{contacts:[{t0:0,t1:1,by:"a",limb:"handR"}]}},
    {state:{roll:4},occupied:true},{reach:true},{key:true}];
  for(const options of cases) {
    const {fig,seg,track,solve}=fixture(options);
    seg.clip=getClip("hammer_nail");
    setPose(fig,seg.clip,.35);
    if(options.reach) track.reach.push({limb:"handR",t0:0,t1:1});
    if(options.key) seg.wristR=[0,0,0];
    const before=fig.handR.matrixWorld.clone();
    solve(.35);
    fig.root.updateMatrixWorld(true);
    assert.deepEqual(fig.handR.matrixWorld,before);
  }
});
