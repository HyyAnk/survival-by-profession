import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { validateH3Episode } from "../../validate.mjs";
import { usesHumanHands } from "../../../../channel/h3/engine/hand-performance.js";
import { actingErrors, stageHandModel } from "./contract.mjs";

const review={version:1,cues:[],hands:"grouped"};

test("new production stages and directed contact use human hands while comparison takes keep the old rig",()=>{
  for(const [options,expected] of [
    [{},true],[{rehearse:true},false],[{rehearse:true,fingerContact:true},true],
  ]) {
    const scene=stageHandModel(options);
    assert.deepEqual(scene,expected?{handModel:"grouped"}:{});
    assert.deepEqual(actingErrors(scene),[]);
    assert.equal(usesHumanHands(scene),expected);
  }
});

test("validation accepts normal, archived and earlier finger review stages",()=>{
  for(const [scene,grouped] of [
    [{},false],[{handModel:"classic"},false],[{handModel:"grouped"},true],
    [{filmActing:review},true],[{filmActing:review,handModel:"grouped"},true],
    [{filmActing:{version:1,cues:[]},handModel:"classic"},false],
  ]) {
    assert.deepEqual(actingErrors(scene),[]);
    assert.equal(usesHumanHands(scene),grouped);
  }
});

test("a classic stage cannot request a seated finger link even without a plan-wide override",()=>{
  const scene={handModel:"classic",filmActing:{version:1,cues:[],hold:{fingers:{}}}};
  assert.ok(actingErrors(scene).some(problem=>problem.includes("requires grouped")));
  assert.throws(()=>usesHumanHands(scene),/requires grouped/);
});

test("the stage validator rejects the same hand selection errors as the player before packaging",async t=>{
  const dir=mkdtempSync(path.join(tmpdir(),"h3-hand-contract-"));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const save=(name,value)=>writeFileSync(path.join(dir,name+".json"),JSON.stringify(value));
  save("cast",{actors:{}});
  save("world",{prefabs:[]});
  const pos=[0,1,2],look=[0,1,0];
  const camera={shots:[{t0:0,t1:1,pos0:pos,pos1:pos,look0:look,look1:look}]};
  for(const input of [
    {handModel:"unexpected"},{handModel:null},{handModel:["grouped"]},
    {handModel:"classic",filmActing:review},{filmActing:{...review,hands:"other"}},
  ]) {
    save("scene",{duration:1,actors:{},camera,...input});
    const result=await validateH3Episode(dir);
    assert.equal(result.ok,false);
    assert.throws(()=>usesHumanHands(input),error=>result.errors.includes("[ACTING] "+error.message));
  }
});
