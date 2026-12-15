import test from "node:test";
import assert from "node:assert/strict";
import { installRigAssets } from "../../headless-rig.mjs";
import { createFigure3 } from "../../../../channel/h3/engine/rig3.js";
import { dimsFromFig } from "../../../../channel/h3/engine/motion-ik.js";
import { compileTrack, evalTrack, applyTrackResult } from "../../../../channel/h3/engine/motion-track.js";
import { seatedHands } from "../../../../channel/h3/engine/seated-hands.js";
import { measureLapGap } from "../../../../channel/h3/engine/hand-clearance.js";
import { Vector3 } from "../../../../channel/h3/vendor/three.module.js";
import "../../../../channel/h3/engine/clips/index.js";

let restore;
test.before(async()=>{
  restore=await installRigAssets(["trousers","tee","coat","robe","dress","shoe","fist","claw"]);
});
test.after(()=>restore?.());

function fixture(cfg,clip="sit_upright",support,hold) {
  const fig=createFigure3(cfg,{cinematic:true,groupedHands:true,actorId:"a"});
  const spec={start:{pos:[.8,-1.1],yaw:.61},segs:[{t0:0,clip,support}]};
  const track=compileTrack(spec,{duration:6,dims:dimsFromFig(fig),seed:2});
  const solve=seatedHands({filmActing:{hold}},new Map([["a",fig]]),new Map([["a",track]]));
  return t=>{
    const frame=evalTrack(track,t);
    applyTrackResult(fig,frame);
    fig.setHands(frame.hands);
    fig.root.updateMatrixWorld(true);
    solve(t);
    return fig;
  };
}

function checkLap(fig,side) {
  const hit=measureLapGap(fig,side);
  assert.ok(hit && Math.abs(hit.gap)<.002,JSON.stringify(hit));
  assert.ok(["pad","thumb"].includes(hit.part));
  assert.ok(hit.point.length===3 && hit.point.every(Number.isFinite));
  return hit;
}

const trousers="#273949";
const costumes={bare:{},shirt:{trousers,shirt:"#c9a63a"},coat:{trousers,coat:"#5a4030"},
  robe:{trousers,robe:"#222222"},dress:{dress:"#614938"}};

test("both palms rest on the deformed thigh, trouser knee or hem across heights",t=>{
  const rows=[];
  for(const [costume,cfg] of Object.entries(costumes)) for(const height of [.83,1,1.18]) {
    const sample=fixture({...cfg,height}), fig=sample(1);
    for(const side of ["L","R"]) {
      const {gap,part}=checkLap(fig,side);
      rows.push({costume,height,side,part,mm:+(gap*1000).toFixed(3)});
    }
  }
  t.diagnostic(JSON.stringify(rows));
});

test("the probe reads the live hand and distinguishes separation, contact and penetration",()=>{
  const sample=fixture(costumes.robe);
  const fig=sample(.4), first=checkLap(fig,"L");
  const wrist=fig.handL, at=wrist.getWorldPosition(new Vector3());
  for(const dy of [.018,-.018]) {
    const raised=at.clone();
    raised.y+=dy;
    wrist.position.copy(wrist.parent.worldToLocal(raised));
    fig.root.updateMatrixWorld(true);
    const hit=measureLapGap(fig,"L");
    assert.equal(Math.sign(hit.gap),Math.sign(dy));
    assert.ok(Math.abs(hit.gap)>.012);
  }
  wrist.position.copy(wrist.parent.worldToLocal(at));
  sample(3.5);
  const again=checkLap(sample(.4),"L");
  assert.ok(Math.abs(again.gap-first.gap)<1e-8);
  fig.setHandSide("L","point");
  assert.equal(measureLapGap(fig,"L"),null);
});

function clearance(fig,side,height) {
  const hand=fig.handShape(side,fig.getHands()[side]);
  let min=Infinity;
  for(const part of ["pad","thumb"]) {
    const mesh=hand.getObjectByName(part), p=mesh.geometry.attributes.position;
    for(let i=0;i<p.count;i++)
      min=Math.min(min,mesh.getVertexPosition(i,new Vector3()).applyMatrix4(mesh.matrixWorld).y-height);
  }
  return min;
}

test("a low armrest bears the fingertips without bending a straight arm through a right angle",()=>{
  for(const height of [.78,1,1.18]) for(const armrest of [0,.02,.07]) {
    const support={kind:"seat",height:.42,armrest};
    const fig=fixture({height,trousers},"sit_armrest",support)(1);
    for(const side of ["L","R"]) {
      assert.ok(Math.abs(clearance(fig,side,.42+armrest))<.001);
      const q=fig["hand"+side].quaternion;
      assert.ok(Math.hypot(q.w,q.y)>Math.cos(60*Math.PI/360));
    }
  }
});

test("the seated hold keeps one hand on the slab and the other three on their own clothing",()=>{
  const support={kind:"seat",at:[.8,.52,-1.1],floor:0};
  const actor=fixture({height:1.02,shirt:"#c9a63a"},"sit_chair",support,{actor:"a",other:"b",press:2})(1);
  const other=fixture({height:1,coat:"#5a4030"},"sit_chair",support,{actor:"b",other:"a",press:2})(1);
  assert.ok(Math.abs(clearance(actor,"R",.52))<.001);
  checkLap(actor,"L");
  for(const side of ["L","R"]) checkLap(other,side);
});
