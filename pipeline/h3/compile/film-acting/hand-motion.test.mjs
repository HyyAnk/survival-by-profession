import test from "node:test";
import assert from "node:assert/strict";
import {motionPeaks,motionNotes,auditNotes,auditTable} from "../../film-props/rehearsal/hand-motion.mjs";

const fixture=()=>({source:"hash",fps:24,windows:[{kind:"pull",start:24,end:26,hands:[["a","L"],["b","R"]],
  samples:[[["cup",0,0,20],["open",0,0,0]],[["cup",22,1,21],["pinch",18,21,22]],
    [["cup",9,13,10],["pinch",45,10,10]]]}]});

test("motion report identifies the time and side of each independent peak",()=>{
  const motion=motionPeaks(fixture(),"hash");
  assert.deepEqual(motion[0].mm,{value:22,time:1.042,shape:"cup"});
  assert.deepEqual(motion[1].mm,{value:45,time:1.083,shape:"pinch"});
  assert.equal(motion[1].angle.time,1.042);
  assert.match(motionNotes([{scene:38,motion}]).join("\n"),/b · R/);
  assert.deepEqual(motionNotes([{}]),[]);
});

test("motion evidence rejects stale, invalid or incomplete frames",()=>{
  assert.throws(()=>motionPeaks(fixture(),"old"));
  for(const breakIt of [w=>w.samples.pop(),w=>w.samples[0].pop(),w=>w.samples[0][0][1]=3,
    w=>w.samples[1][1][2]=null,w=>w.samples[2][1][3]=181]) {
    const record=fixture();
    breakIt(record.windows[0]);
    assert.throws(()=>motionPeaks(record,"hash"));
  }
});

test("the player audit distinguishes older reviews, missing actors and measured findings",()=>{
  assert.equal(auditNotes(fixture(),"hash",5),undefined);
  assert.deepEqual(auditTable([{}]),[]);
  const audit={frames:3,hands:6,overflow:false,findings:[
    {actor:"a",side:"L",time:1.5,value:94,code:"wrist-degrees",target:""}]};
  const record={...fixture(),audit};
  assert.match(auditTable([{scene:4,audit:auditNotes(record,"hash",5)}]).join("\n"),/1.500 s · a · L · wrist-degrees · 94/);
  assert.throws(()=>auditNotes(record,"stale",5));
  assert.throws(()=>auditNotes(record,"hash",1));
  assert.throws(()=>auditNotes({...record,audit:null},"hash",5));
  assert.match(auditTable([{scene:4,audit:{...audit,hands:0,findings:[]}}]).join("\n"),/chưa thấy/);
});
