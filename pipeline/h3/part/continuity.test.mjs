import test from "node:test";
import assert from "node:assert/strict";
import { carryCharacters } from "./characters.mjs";
import { carryRooms } from "./rooms.mjs";
import { compareContinuation,verifyHandoff } from "./handoff.mjs";

function stage(n,room = "A",ids = ["you","extra1"]) {
  const actors = fn => Object.fromEntries(ids.map(id => [id,fn(id)]));
  return { id:"s"+n,room,world:{prefabs:[{id:"door",type:"cell_door",state:"closed"}]},
    cast:{rig:"d",actors:actors(() => ({hair:"crop",expr:"focused"}))},
    scene:{compiled:{scene:n,from:n*10,lines:["line"+n]},duration:5,items:[],
      actors:actors(() => ({motion:{start:{pos:[0,0],yaw:0},segs:[{t0:0,clip:"idle_alert"}]}}))} };
}
const entries = [{id:"line1",scene:1,start:11.5}];
const cue = {line:"line1",who:["you"],emotion:"worried",span:1,fatigue:.6,fact:"secret",condition:"tired"};

test("a private fact, fatigue and lost clothing survive an absence without leaking to a reused extra",() => {
  const a = stage(1), b = stage(2,"B",["other","extra1"]), c = stage(3);
  Object.assign(a.cast.actors.you,{cap:true,wardrobeEvents:[{at:2,damage:2,lose:["cap"]}]});
  c.cast.actors.extra1.hair = "long";
  const [one,two,three] = carryCharacters([a,b,c],["you","other"],entries,[cue]);
  assert.equal(one.events[0].t,1.5);
  assert.deepEqual(one.before.you.knows,[]);
  assert.deepEqual(two.after.other.knows,[]);
  assert.equal(three.before.you.fatigue,.6);
  assert.equal(three.before.you.condition,"tired");
  assert.equal(three.before.you.emotion,"worried");
  assert.deepEqual(three.before.you.knows,["secret"]);
  assert.equal(three.before.extra1,undefined);
  assert.equal(c.cast.actors.you.cap,null);
  assert.equal(c.cast.actors.you.clothingDamage,2);
  assert.equal(a.scene.actors.you.exprTracks[0].t0,1.5);
});

test("bad time, missing line, absent listener and wrong identity stop the build",() => {
  const run = (e,rows=entries) => carryCharacters([stage(1)],["you"],rows,[e]);
  assert.throws(() => run(cue,[]),/Bad cue/);
  assert.throws(() => run({...cue,delay:6}),/Bad cue/);
  assert.throws(() => run({...cue,line:"other"}),/Missing/);
  assert.throws(() => run({...cue,who:["extra1"]}),/Absent/);
  const a = stage(1), b = stage(2);
  b.cast.actors.you.hair = "different";
  assert.throws(() => carryCharacters([a,b],["you"],[]),/appearance/);
});

test("a named carried prop requires a reason to change owner",() => {
  const a = stage(1), b = stage(2);
  const keys = actor => ({name:"office_keys",id:"keys",attach:[{actor,mode:"hand",t:0}]});
  a.scene.items.push(keys("you"));
  b.scene.items.push(keys("other"));
  assert.throws(() => carryCharacters([a,b],["you","other"],[]),/owner/);
  b.transfers = {office_keys:"Returned during the interval"};
  assert.equal(carryCharacters([a,b],["you","other"],[])[1].carriedOut.office_keys.actor,"other");
});

test("door angles and a placed object survive a return but do not leak to a different room",() => {
  const a = stage(1), b = stage(2,"B"), c = stage(3);
  a.world.prefabs[0].openAnim = {openStart:1,openAngle:1.38,closeStart:3,restAngle:.09};
  a.scene.items.push({id:"chain",kit:{id:"chain"},at:{world:[1,0,0]}});
  a.scene.actors.you.motion.items = [{act:"take",item:"chain",t:1},{act:"put",item:"chain",t:3,to:{world:[2,1,0]}}];
  const reports = carryRooms([a,b,c]);
  assert.equal(b.world.prefabs[0].state,"closed");
  assert.deepEqual(b.scene.items,[]);
  assert.equal(c.world.prefabs[0].state,"ajar");
  assert.equal(c.world.prefabs[0].ajarAngle,.09);
  assert.deepEqual(c.scene.items[0].at.world,[2,1,0]);
  assert.equal(reports[2].previous,"s1");
  assert.equal(a.world.prefabs[0].state,"closed");
});

test("a collected object is absent on the next visit and a moving door cannot silently reset",() => {
  const a = stage(1), b = stage(2,"B"), c = stage(3);
  a.scene.items.push({id:"bag",name:"case",attach:[{t:0,mode:"world",pos:[1,0,0]}]});
  b.scene.items.push({id:"bag",name:"case",attach:[{t:0,mode:"hand",actor:"you"}]});
  const [old] = carryRooms([a,b,c]);
  assert.ok(old.props.case);
  assert.deepEqual(c.scene.items,[]);
  a.world.prefabs[0].openAnim = {openStart:4.9,openDur:1};
  assert.throws(() => carryRooms([a]),/still moving/);
});

test("handoff catches repeated frames, released contact, switched foot, pose and speed drift",() => {
  const prev = {frame:1}, next = {frame:2,contacts:["hold"],support:["R"],pose:[1],velocity:[.2]};
  for (const changed of [{frame:1},{contacts:[]},{support:["L"]},{pose:[1.2]},{velocity:[1]}])
    assert.throws(() => compareContinuation(prev,[next],[{...next,...changed}]));
  assert.throws(() => compareContinuation(prev,[next],[]),/Incomplete/);
});

test("a separate worker resumes a moving actor exactly on the next tick",async () => {
  const a = stage(1,"A",["you"]);
  a.scene.actors.you.motion.segs = [{t0:0,clip:"walk",to:[0,4],arrive:4.5}];
  const [result] = await verifyHandoff(a,[{actor:"you",frame:30}]);
  assert.equal(result.first,30);
  assert.equal(result.last,119);
  assert.ok(result.speed > .1);
  assert.equal(result.maxPose,0);
  assert.equal(result.maxVelocity,0);
});
test("a named stowed prop is restored with its original variant after an absence",() => {
  const a = stage(1), b = stage(2,"B",["other"]), c = stage(3);
  a.scene.items.push({name:"work_keys",id:"keys",params:{variant:"brass"},
    attach:[{t:0,actor:"you",mode:"hand",hand:"L"},{t:4,actor:"you",mode:"stow",mount:"belt_l"}]});
  carryCharacters([a,b,c],["you","other"],[]);
  assert.deepEqual(b.scene.items,[]);
  assert.equal(c.scene.items[0].params.variant,"brass");
  assert.deepEqual(c.scene.items[0].attach,[{t:0,actor:"you",mode:"stow",mount:"belt_l",blend:0}]);
});

test("a declared loss at the scene boundary is preserved",() => {
  const a = stage(1), b = stage(2);
  a.cast.actors.you.cap = true;
  b.cast.actors.you.cap = null;
  b.changes = {you:{lost:["cap"]}};
  assert.equal(carryCharacters([a,b],["you"],[])[1].before.you.look.cap,null);
});
