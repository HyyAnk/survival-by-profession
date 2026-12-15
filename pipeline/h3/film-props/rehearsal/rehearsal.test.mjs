import assert from "node:assert/strict";
import test from "node:test";
import {frame,handoff,routeCheck} from "./space.mjs";
import {rehearsalErrors} from "./contract.mjs";
import {rehearseScene} from "./direction.mjs";
import {evaluateFrame} from "./evidence.mjs";

test("the selected button digit must support, approach, depress and release the cap",()=>{
  const e={kind:"pass",mount:"wrist_l",prop:"timer",t0:2,t:3};
  const hand=(index,travel=0)=>({parts:{index,thumb:.06,pad:.021},travel,
    casing:{index:.0001,thumb:.0007,pad:.0005},depth:-.0003,bend:35});
  const row={...e,time:3,source:"v",inFrame:true,blocked:false,mountError:0,mountErrors:[0,0],
    hands:[hand(.012),hand(.13)],press:hand(.0003,.003),carry:Array.from({length:6},()=>hand(.012)),
    buttonPath:[hand(.025),hand(.002),hand(.0003,.003),hand(.023)]};
  const check=()=>evaluateFrame(e,row,"v","grouped");
  assert.equal(check(),null);
  row.leadIn=[1.96,2,2.04].map(time=>({...hand(.012),time}));
  assert.equal(check(),null);
  row.leadIn[0].casing.index=-.009;
  assert.ok(check());
  row.leadIn[0].casing.index=.0001;
  row.leadIn[2].time=2;
  assert.ok(check());
  row.leadIn[2].time=2.04;
  e.pressFinger="thumb";
  assert.ok(check());
  e.pressFinger="index";
  row.carry[0].bend=75;
  assert.ok(check());
  row.carry[0].bend=35;
  for(const change of [{depth:null},{bend:78},{travel:0},{parts:{thumb:0}}]) {
    const before=row.press;
    row.press={...before,...change};
    assert.ok(check());
    row.press=before;
  }
  row.buttonPath[3].travel=.003;
  assert.ok(check());
});

test("stale, occluded and unmeasured frames cannot confirm contact",()=>{
  const event={t:2,prop:"horn",kind:"pass"};
  const row={source:"a",time:2,prop:"horn",kind:"pass",contact:0.07,inFrame:true,blocked:false};
  assert.equal(evaluateFrame(event,row,"a"),null);
  for(const change of [{source:"b"},{time:4},{contact:undefined},{contact:0.28},{blocked:true},{inFrame:false}])
    assert.ok(evaluateFrame(event,{...row,...change},"a"));
});

const room={box:[[-40,0,9],[-29,4,37]]};
function roomWorld() {
  return {filmSet:{},rooms:{change:room},prefabs:[{parts:[
    {k:"box",id:"bench",p:[-36,0.49,20],s:[5,0.1,0.59]},
    {k:"box",id:"ceiling",p:[-36,3.7,20],s:[6,0.2,6]},
  ]}]};
}
function changeRoom() {
  return {compiled:{episode:"H3-E047",scene:11,filmProps:[]},actors:{you:{motion:{
    start:{pos:[-34.996,20.803]},segs:[{t0:0,clip:"idle_alert"},
      {t0:42.678,clip:"walk",to:[-36.578,17.407],arrive:45.413},{t0:45.413,clip:"untie"}],
  }}}};
}

test("bench bypass keeps arrival, action and destination, and clears the measured set",()=>{
  const scene=changeRoom(), report=rehearseScene(scene,roomWorld(),[]);
  assert.deepEqual(report.replaced[0].blockers,["bench"]);
  assert.equal(report.routes.length,3);
  assert.ok(report.routes.every(r=>!r.blockers.length && r.speed<1.66));
  const segs=scene.actors.you.motion.segs;
  assert.equal(segs.at(-2).arrive,45.413);
  assert.deepEqual(segs.at(-2).to,[-36.578,17.407]);
  assert.equal(segs.at(-1).clip,"untie");
});
test("a changed set that blocks the bypass preserves the source and records a blocker",()=>{
  const scene=changeRoom(), saved=structuredClone(scene), world=roomWorld();
  world.prefabs[0].parts.push({k:"box",id:"locker",p:[-33.1,1,20],s:[0.55,2,0.9]});
  const report=rehearseScene(scene,world,[]);
  assert.deepEqual(scene,saved);
  assert.ok(report.routes[0].blockers.includes("bench"));
});
test("sampled route rejects off-set positions and invalid clocks",()=>{
  const world=roomWorld();
  assert.ok(routeCheck(world,[-35,12],[-28,12],4).blockers.includes("room-boundary"));
  assert.throws(()=>routeCheck(world,[0,0],[0,1],0),/Invalid/);
  assert.throws(()=>rehearseScene(changeRoom(),{},[]),/fresh/);
});
function passScene(){
  return {duration:6,compiled:{filmProps:[{prop:"horn",transfers:[{from:"ray",to:"you",cue:3,metres:19.19,t:2}]}]},
    camera:{shots:[{t0:0,t1:2,locked:true},{t0:2,t1:6,frame:{on:"ray"}}]},
    actors:{you:{motion:{start:{pos:[0,0]}}},ray:{}},items:[{id:"megaphone",name:"horn",attach:[
      {t:0,mode:"hand",actor:"ray",hand:"L"},{t:2,mode:"hand",actor:"you",hand:"L"},
    ]}]};
}
test("transfer restores spoken cue, records the original gap, and enforces one owner",()=>{
  const scene=passScene();
  assert.throws(()=>handoff(scene,"horn","ray","you",[12,0]),/Unreachable/);
  scene.rehearsal=[handoff(scene,"horn","ray","you",[0.83,0])];
  const r=scene.compiled.filmProps[0].transfers[0];
  assert.deepEqual([r.beforeMetres,r.metres,r.t],[19.19,0.83,3]);
  assert.equal(scene.items[0].attach[1].t,3);
  assert.deepEqual(rehearsalErrors(scene),[]);
  scene.items[0].attach[1].t=3.2;
  assert.match(rehearsalErrors(scene)[0],/handoff/);
  scene.items.push(scene.items[0]);
  assert.match(rehearsalErrors(scene)[0],/unbound/);
});
test("camera never silently overrides locked cuts or changes adjacent edit points",()=>{
  const scene=passScene(), args=[["ray","you"],[0,2,3],[0,1,0]];
  assert.throws(()=>frame(scene,1,...args),/locked/);
  frame(scene,3,...args);
  assert.deepEqual(scene.camera.shots.map(s=>[s.t0,s.t1]),[[0,2],[2,6]]);
  assert.deepEqual(scene.camera.shots[1].subjects,["ray","you"]);
  assert.equal(scene.camera.shots[1].frame,undefined);
});
test("ordinary scenes are unaffected, invalid windows and participants fail before playback",()=>{
  assert.deepEqual(rehearsalErrors({}),[]);
  assert.ok(rehearsalErrors({rehearsal:[null]}).length);
  const scene=passScene();
  scene.rehearsal=[{kind:"speak",prop:"horn",actor:"missing",side:"L",t:3,t0:2,t1:4}];
  assert.match(rehearsalErrors(scene)[0],/participants/);
  scene.rehearsal[0].t1=60;
  assert.match(rehearsalErrors(scene)[0],/window/);
});
