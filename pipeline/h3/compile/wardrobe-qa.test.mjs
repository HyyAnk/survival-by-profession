import assert from "node:assert/strict";
import test from "node:test";
import { accessoryPlan, accessoryErrors, accessoryHistory, auditAccessories } from "./wardrobe-qa.mjs";
import { planHatMotion } from "./hat-motion.mjs";
import { carryHats } from "./hat-continuity.mjs";
import { finishFilmQA, filmSummary, qualityLines } from "./film-qa.mjs";

function take(n,room = "kitchen",mode = "remove",rooms = new Map()) {
  const scene = {duration:5,compiled:{scene:n},actors:{you:{motion:{start:{pos:[0,0],yaw:0},segs:[{t0:0,clip:"idle_alert"}]}}},
    camera:{fov:50,shots:[{t0:0,t1:5,frame:{on:"you",size:3,from:0},subjects:["you"],follow:"still"}]}};
  const people = [{id:"you",char:{}}];
  const cfg = {chefHat:"#ffffff",glasses:true,hair:"bob",height:1};
  const cast = {rig:"d",actors:{you:cfg}};
  const ctx = {scene,cast,world:{prefabs:[]},people,room,review:[],decisions:[],history:accessoryHistory()};
  if (mode === "remove") {
    ctx.decisions.push({sourceScene:n,actor:"you",key:"chefHat",reason:"scripted-removal",line:"a"});
    planHatMotion({...ctx,number:n,lines:[{id:"a",a:.5,b:2}],posAt:() => [0,0],clear:() => true});
  } else if (mode === "off") {
    scene.compiled.wardrobeProgression = {losses:[{actor:"you",key:"chefHat",scene:n}]};
    cfg.chefHat = null;
  } else if (mode === "memory") scene.look = "memory";
  else if (mode === "changed") ctx.changes = {you:{outfit:true}};
  carryHats(rooms,room,scene);
  scene.compiled.accessoryPlan = accessoryPlan(ctx);
  return ctx;
}

const actors = ctx => new Map(Object.entries(ctx.cast.actors));
const errors = ctx => accessoryErrors(ctx.scene,actors(ctx));

test("entry, hair, essential glasses, occupied hand, duplicate and retimed loss are checked on live data", () => {
  const cases = [
    [x => delete x.cast.actors.you.chefHat,"WARDROBE_ENTRY"],
    [x => x.cast.actors.you.cap = "#112233","WARDROBE_ENTRY"],
    [x => x.cast.actors.you.hair = "crop","WARDROBE_LOOK"],
    [x => delete x.cast.actors.you.glasses,"WARDROBE_LOOK"],
    [x => x.scene.items = [{at:{actor:"you",hand:x.scene.hatMotions[0].side}}],"HAT_MOTION"],
    [x => x.cast.actors.you.wardrobeEvents.push({at:3,lose:["chefHat"]}),"HAT_MOTION"],
    [x => x.cast.actors.you.wardrobeEvents[0].at += .1,"WARDROBE_TIME"],
    [x => x.scene.hatMotions[0].land[1] += .15,"HAT_PLACEMENT"],
    [x => delete x.scene.hatMotions,"HAT_PLACEMENT"],
    [x => x.cast.actors.you.wardrobeEvents = [{}],"WARDROBE_TIME"],
  ];
  for (const [change,code] of cases) {
    const ctx = take(1);
    ctx.scene.compiled.filmQA = {accessories:auditAccessories(ctx)};
    assert.equal(ctx.scene.compiled.filmQA.accessories.status,"pass");
    change(ctx);
    assert.ok(errors(ctx).some(e => e.includes(code)),code);
  }
  const legacy = take(1);
  delete legacy.scene.compiled.accessoryPlan;
  assert.deepEqual(errors(legacy),[]);
  assert.deepEqual(accessoryErrors({actors:{}},new Map()),[]);
});

test("room audit handles absence, isolated memories, an explicit outfit change and a standalone return", () => {
  const rooms = new Map(), history = accessoryHistory();
  const check = ctx => history(ctx.scene,actors(ctx));
  const original = take(1,"kitchen","remove",rooms);
  assert.deepEqual(check(original),[]);
  assert.deepEqual(check(take(2,"road","off",rooms)),[]);
  assert.deepEqual(check(take(3,"kitchen","memory",rooms)),[]);
  const back = take(4,"kitchen","off",rooms);
  assert.deepEqual(check(back),[]);
  assert.deepEqual(errors(back),[]);
  back.scene.hatMotions[0].land[0] += .1;
  assert.match(errors(back)[0],/HAT_PLACEMENT/);
  assert.match(check(back)[0],/HAT_ROOM/);
  assert.match(check(take(5,"kitchen","off"))[0],/HAT_ROOM/);
  assert.match(check(take(6,"street","on"))[0],/WARDROBE_RETURN/);
  assert.deepEqual(check(take(7,"street","changed")),[]);
  const wrong = take(8,"street","off");
  wrong.scene.hatMotions = back.scene.hatMotions;
  assert.match(check(wrong)[0],/HAT_ROOM/);
});

test("uniform defaults cannot bring a lost helmet back and film QA blocks the stage", () => {
  const ctx = take(1,"station","off");
  const cfg = ctx.cast.actors.you;
  ctx.scene.compiled.wardrobeProgression.losses[0].key = "hardhat";
  Object.assign(cfg,{outfit:"fireCrew",hardhat:null});
  ctx.scene.compiled.accessoryPlan = accessoryPlan(ctx);
  assert.deepEqual(errors(ctx),[]);
  ctx.source = {bar:{text:"Depot"},lines:[{text:"Smoke fills the building."}]};
  const hazard = auditAccessories(ctx);
  assert.equal(hazard.status,"review");
  assert.equal(hazard.review[0].code,"HAT_PROTECTION");
  assert.equal(cfg.hardhat,null);
  delete cfg.hardhat;
  const accessories = auditAccessories(ctx);
  assert.equal(accessories.status,"blocked");
  assert.ok(accessories.errors.some(e => e.includes("WARDROBE_RETURN")));
  const stage = {id:"s1",scene:1,todo:[],gaps:[]};
  stage.filmQA = finishFilmQA(stage,{checks:[],repairs:[],accessories},{warnings:[],errors:[]},(s,g) => s.gaps.push(g));
  const summary = filmSummary([stage],1,stage.gaps);
  assert.equal(summary.status,"blocked");
  assert.match(qualityLines(summary,[stage]).join("\n"),/WARDROBE_RETURN/);
});

test("a hat cannot vanish between full takes without a loss or outfit change", () => {
  const history = accessoryHistory(), first = take(1,"road","on"), next = take(2,"street","on");
  assert.deepEqual(history(first.scene,actors(first)),[]);
  delete next.cast.actors.you.chefHat;
  next.scene.compiled.accessoryPlan = accessoryPlan({...next,trackRooms:true});
  const result = auditAccessories({...next,history});
  assert.equal(result.status,"blocked");
  assert.match(result.continuityErrors[0],/WARDROBE_ENTRY/);
});

test("a hidden release and long wear request review without forcing a wardrobe change", () => {
  const ctx = take(1);
  const pos = [0,1.6,4], look = [10,1.6,4];
  ctx.scene.camera.shots = [{t0:0,t1:5,pos0:pos,pos1:pos,look0:look,look1:look}];
  const result = auditAccessories(ctx);
  assert.equal(result.status,"review");
  assert.equal(result.coverage.length,2);
  assert.ok(result.review.every(r => r.code === "HAT_COVERAGE" && r.line === "a"));
  const long = take(2,"road","on");
  long.decisions = [{scene:2,actor:"you",key:"chefHat",reason:"no-safe-cut",review:true}];
  const original = structuredClone(long.cast);
  const q = auditAccessories(long);
  assert.equal(q.status,"review");
  assert.equal(q.review[0].code,"HAT_DURATION");
  assert.deepEqual(long.cast,original);
});
