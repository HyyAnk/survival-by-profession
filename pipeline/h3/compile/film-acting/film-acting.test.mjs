import assert from "node:assert/strict";
import test from "node:test";
import { Object3D } from "../../../../channel/h3/vendor/three.module.js";
import { filmActingPass } from "../../../../channel/h3/engine/film-acting.js";
import { stopwatchFace } from "../../../../channel/h3/engine/stopwatch.js";
import { compileSpeech } from "../../../../channel/h3/engine/speech.js";
import { directFilmActing } from "./direction.mjs";
import { actingErrors } from "./contract.mjs";
import { verifyHold } from "../../film-props/rehearsal/acting-evidence.mjs";

const actor=x=>({motion:{start:{pos:[x,0]},segs:[{t0:0,clip:"idle_alert"}]}});
const fixture=()=>({duration:8,compiled:{},actors:{a:actor(0),b:actor(1)},
  speech:[{line:"l",actor:"a",to:"b",t0:2,t1:4,env:"032",visemes:"AAE"}]});
const direct=s=>directFilmActing(s,{},[],["a","b"],{});

test("anticipation and a delayed reply replace only the automatic turn",()=>{
  const s=fixture();
  const raw=structuredClone(s.speech);
  const before=compileSpeech(s);
  assert.equal(before.turns.size,2);
  const result=direct(s);
  assert.equal(result.lines,1);
  const [a,b]=s.filmActing.cues;
  assert.ok(a.t0<2 && b.t0>2 && b.t1>4);
  assert.deepEqual(s.speech,raw);
  assert.equal(compileSpeech(s).turns.size,0);
  assert.deepEqual(compileSpeech(s).mouths,before.mouths);
  assert.throws(()=>direct(s),/undirected/);
});

test("leave distant, remote, frozen, busy, missing or opted-out partners alone",()=>{
  for(const change of [
    s=>s.actors.b=actor(7),s=>delete s.actors.b,s=>s.actors.b.hideAt=3,
    s=>s.actors.b.motion.freeze={t0:1},s=>s.actors.a.motion.segs[0].clip="walk",
    s=>s.actors.a.motion.upper=[{t0:1,clip:"wave"}],
    s=>s.speech[0].listen=false,s=>s.speech[0].acting=false,
    s=>s.speech[0].turn=false,s=>delete s.actors.a.motion.segs,
    s=>s.speech[0].manner="amplified",s=>s.speech[0].manner="over radio"
  ]) {
    const s=fixture(); change(s);
    assert.equal(direct(s).cues,0);
    assert.equal(s.filmActing,undefined);
  }
});

test("contact has priority and an authored eye cue survives",()=>{
  const s=fixture();
  const eye={t0:1,t1:5,x:.4,y:.2};
  s.actors.a.eyes=[eye];
  s.rehearsal=[{kind:"pass",from:"a",to:"b",t0:1.7,t:2.4,t1:3.2}];
  direct(s);
  assert.deepEqual(s.filmActing.cues.map(c=>c.role),["offer","receive"]);
  assert.deepEqual(s.actors.a.eyes,[eye]);
  assert.ok(s.actors.b.eyes[0].y>.5);
  assert.deepEqual(actingErrors(s),[]);
});

test("invalid timing, stale dialogue, unknown actors and unbound watch fail validation",()=>{
  for(const change of [s=>s.speech=[],s=>s.filmActing.cues[0].t1=9,
    s=>s.filmActing.cues.push(s.filmActing.cues[0]),s=>delete s.actors.a,
    s=>s.filmActing.hold={},s=>s.filmActing.cues.push(null)]) {
    const s=fixture(); direct(s); change(s);
    assert.ok(actingErrors(s).length);
  }
});

function body(x) {
  const root=new Object3D(),lowerSpine=new Object3D(),upperChest=new Object3D(),head=new Object3D();
  root.position.x=x;
  root.add(lowerSpine); lowerSpine.add(upperChest); upperChest.add(head);
  head.position.y=1.5;
  return {root,lowerSpine,upperChest,head};
}

test("body pose is independent of cast order and continuous at the cue boundary",()=>{
  const s=fixture(); direct(s);
  const actors=new Map([["a",body(0)],["b",body(1)]]);
  const sample=t=>{
    for(const f of actors.values()) for(const node of [f.head,f.lowerSpine,f.upperChest]) node.quaternion.identity();
    filmActingPass(s.filmActing,actors)(t);
    return [...actors.values()].map(f=>[f.head.rotation.y,f.upperChest.rotation.x]);
  };
  const initial=sample(0), peak=sample(2.81);
  assert.ok(peak[0][0]>.5 && peak[1][0]<-.5 && peak[1][1]>0);
  assert.deepEqual(sample(5),initial);
  s.filmActing.cues.reverse();
  assert.deepEqual(sample(2.81),peak);
  assert.ok(Math.abs(sample(4.439)[1][0])<.0001);
  actors.get("a").root.visible=false;
  assert.deepEqual(sample(2.81),initial);
});

test("watch contact cannot outlive ownership or the measured stage",()=>{
  const s=fixture();
  s.filmActing={version:1,cues:[],hold:{actor:"a",other:"b",prop:"timer",t0:1,press:2,release:5,t1:6}};
  s.items=[{id:"stopwatch",name:"timer",screen:{stop:2},attach:[{t:0,actor:"a",mount:"wrist_l"}]}];
  assert.deepEqual(actingErrors(s),[]);
  s.items[0].attach.push({t:3,mode:"world"});
  assert.ok(actingErrors(s).length);
  const pose={seat:[0,.62,0],forward:[1,0,0]};
  const record={source:"v1",reverseSeek:true,samples:[2,2.25,5.75].map((time,i)=>
    ({time,image:"s52-hold-0"+i+".jpg",gap:i===2?.5:.05,wrist:[0,0,.9],actor:pose,other:pose}))};
  const verify=()=>verifyHold(s.filmActing,record,"v1",()=>true);
  assert.equal(verify().gap,.05);
  record.source="old";
  assert.throws(verify,/stale/);
  record.source="v1";
  record.samples[0].gap=.4;
  assert.throws(verify,/contact/);
});

test("release and reverse seek leave the watch clock reproducible",()=>{
  const screen={running:1,stop:4};
  assert.deepEqual(stopwatchFace(screen,4),{text:"STOP",tick:false,flash:false});
  assert.equal(stopwatchFace(screen,3.9).text,"RUN");
  assert.equal(stopwatchFace({running:1},20).text,"RUN");
});
