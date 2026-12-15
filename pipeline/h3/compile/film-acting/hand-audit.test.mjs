import test from "node:test";
import assert from "node:assert/strict";
import {handAudit} from "../../../../channel/h3/engine/hand-audit.js";
import {Object3D} from "../../../../channel/h3/vendor/three.module.js";

function sample(contacts) {
  const root=new Object3D(), parts={};
  for (const side of ["L","R"]) {
    const wrist=new Object3D(), hand=new Object3D(), claws=new Object3D();
    claws.name="turn:claws";
    claws.visible=false;
    claws.add(new Object3D());
    wrist.add(hand,claws);
    root.add(wrist);
    parts["hand"+side]=wrist;
  }
  const f={root,...parts,handShape:s=>parts["hand"+s].children[0],getHands:()=>({L:"rest",R:"rest"})};
  const context={figures:new Map([["eva",f]]),turns:{isDead:(_,t)=>t>=2}};
  const warnings=[];
  return {f,warnings,...handAudit(context,contacts,x=>warnings.push(x))};
}

test("the audit reads final wrists, keeps the worst sample and emits one warning per side",()=>{
  const a=sample();
  a.inspect(0);
  a.f.handL.rotation.x=1.4;
  a.inspect(.7);
  a.f.handL.rotation.x=1.8;
  a.inspect(1);
  a.inspect(.5);
  a.f.root.visible=false;
  a.inspect(2.3);
  assert.equal(a.warnings.length,1);
  const r=a.report();
  assert.equal(r.frames,5);
  assert.equal(r.hands,8);
  assert.deepEqual(r.findings,[{code:"wrist-degrees",actor:"eva",side:"L",value:103.13,time:.5,target:""}]);
  r.findings[0].time=99;
  assert.equal(a.report().findings[0].time,.5);
});

test("either side can fail the change to or from the living hand",()=>{
  const a=sample();
  a.inspect(1.99);
  for(const w of [a.f.handL,a.f.handR]) {
    w.children[0].visible=false;
    w.children[1].visible=true;
  }
  a.inspect(2);
  assert.equal(a.warnings.length,0);
  a.f.handR.children[1].children[0].visible=false;
  a.inspect(2.1);
  a.inspect(1.8);
  assert.deepEqual(a.warnings.map(x=>[x.side,x.target]),[["R","zombie"],["L","living"],["R","living"]]);
});

test("bounded summaries keep different props apart and mark overflow explicitly",()=>{
  const a=sample((t,flag)=>{
    for(let i=0;i<100;i++) flag("test","eva","R",-t,"item"+i);
  });
  a.inspect(1);
  a.inspect(.1);
  assert.equal(a.report().overflow,true);
  assert.equal(a.warnings.length,64);
  assert.equal(a.report().findings[0].value,-1);
  a.reset();
  assert.deepEqual(a.report(),{frames:0,hands:0,overflow:false,findings:[]});
});

test("a new interval excludes the initial render and catches a non-unit wrist",()=>{
  const a=sample();
  a.f.handL.rotation.x=2;
  a.inspect(0);
  a.reset();
  a.f.handL.quaternion.identity();
  a.f.handR.quaternion.set(0,0,0,2);
  a.inspect(4/24);
  assert.equal(a.report().frames,1);
  assert.deepEqual(a.report().findings.map(x=>[x.side,x.code]),[["R","invalid-wrist"]]);
});
