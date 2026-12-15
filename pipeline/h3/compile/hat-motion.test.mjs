import test from "node:test";
import assert from "node:assert/strict";
import { Box3, Scene, Vector3 } from "../../../channel/h3/vendor/three.module.js";
import { createFigure3 } from "../../../channel/h3/engine/rig3.js";
import { HEADWEAR } from "../../../channel/h3/engine/wardrobe-accessories.js";
import { hatErrors, LIFT, settleTime } from "../../../channel/h3/engine/hat-cue.js";
import { stageHats } from "../../../channel/h3/engine/hat-motion.js";
import { installRigAssets } from "../headless-rig.mjs";
import { carryRooms } from "../part/rooms.mjs";
import { planHatMotion } from "./hat-motion.mjs";

function context(key = "chefHat", reason = "scripted-removal") {
  const issues = [];
  return {
    number:1, decisions:[{actor:"you",key,sourceScene:1,reason,line:"l1"}],
    lines:[{id:"l1",a:.4,b:2}], people:[{id:"you",char:{}}],
    scene:{duration:4,actors:{you:{motion:{start:{pos:[0,0],yaw:0}}}}},
    cast:{actors:{you:{[key]:"#119977",height:.97}}},
    posAt:() => [0,0], clear:() => true, issues, review:s => issues.push(s),
  };
}

test("reserve one free hand, reject conflicts introduced later and preserve old authored events", () => {
  const ctx = context();
  ctx.scene.items = [{attach:[{actor:"you",mode:"hand",hand:"R",t:0}]}];
  planHatMotion(ctx);
  const [cue] = ctx.scene.hatMotions;
  assert.equal(cue.side,"L");
  const check = () => hatErrors(ctx.scene,new Map(Object.entries(ctx.cast.actors)));
  assert.deepEqual(check(),[]);
  ctx.scene.items.push({at:{actor:"you",hand:"L"}});
  assert.match(check()[0],/Unavailable hand/);
  ctx.scene.items = [];
  ctx.scene.hatMotions.push({...cue,id:"other"});
  assert.ok(check().length);
  ctx.scene.hatMotions.pop();
  cue.look.hijab = "#ffeecc";
  assert.match(check()[0],/Invalid/);
  delete cue.look.hijab;
  ctx.cast.actors.you.wardrobeEvents[0].at += .2;
  assert.match(check()[0],/matching/);
  const manual = context();
  const event = {scene:1,at:1.2,lose:["chefHat"]};
  manual.people[0].char.wardrobeEvents = [event];
  manual.cast.actors.you.wardrobeEvents = [{at:event.at,lose:event.lose}];
  planHatMotion(manual);
  assert.equal(manual.scene.hatMotions,undefined);
  Object.assign(event,{motion:"remove",hand:"L"});
  planHatMotion(manual);
  assert.equal(manual.scene.hatMotions[0].side,"L");
  assert.equal(manual.cast.actors.you.wardrobeEvents.length,1);
  manual.scene.duration = 1.5;
  assert.throws(() => planHatMotion(manual),/release window/);
});

test("inferred motion declines unsafe staging without writing a timed disappearance", () => {
  for (const change of [c => c.scene.duration = 2, c => c.clear = () => false,
    c => c.scene.actors.you.hideAt = 1.3, c => c.scene.items = [{id:"crate",at:{actor:"you",hand:"R"}}]]) {
    const ctx = context();
    change(ctx);
    planHatMotion(ctx);
    assert.equal(ctx.issues.length,1);
    assert.equal(ctx.scene.hatMotions,undefined);
    assert.equal(ctx.cast.actors.you.wardrobeEvents,undefined);
  }
  const ctx = context();
  ctx.decisions[0].cutOnly = true;
  planHatMotion(ctx);
  assert.equal(ctx.scene.hatMotions,undefined);
});

test("an abandoned hat stays in its own room across absences and skips memories", () => {
  const ctx = context("peakedCap","impact");
  planHatMotion(ctx);
  const stages = ["A","B","A","A","A"].map((room,i) => ({room,id:String(i),world:{},
    scene:i === 0 ? ctx.scene : {duration:4,actors:{},look:i === 2 ? "memory" : undefined}}));
  carryRooms(stages);
  carryRooms(stages);
  assert.deepEqual(stages.map(s => s.scene.hatMotions?.length ?? 0),[1,0,0,1,1]);
  const [cue] = stages[4].scene.hatMotions;
  assert.ok(cue.resting && !cue.actor);
  assert.deepEqual(hatErrors(stages[4].scene,new Map()),[]);
  assert.deepEqual(cue.land,ctx.scene.hatMotions[0].land);
  assert.notEqual(cue.look,ctx.scene.hatMotions[0].look);
});

function nearestVertex(model, target) {
  let distance = Infinity;
  const point = new Vector3();
  model.updateMatrixWorld(true);
  model.traverse(m => {
    if (!m.isMesh) return;
    const attr = m.geometry.attributes.position;
    for (let i=0; i<attr.count; i++) {
      point.fromBufferAttribute(attr,i).applyMatrix4(m.matrixWorld);
      distance = Math.min(distance,point.distanceTo(target));
    }
  });
  return distance;
}

test("real rigs reach the hat, release continuously and land at the same pose on reverse seek and return", async t => {
  t.after(await installRigAssets(["cap"]));
  for (const [i,key] of HEADWEAR.entries()) for (const reason of ["scripted-removal","impact"]) {
    const ctx = context(key,reason);
    if (i%2) ctx.scene.ik = [{actor:"you",side:"R",t0:0,t1:2}];
    planHatMotion(ctx);
    const [cue] = ctx.scene.hatMotions;
    const fig = createFigure3(ctx.cast.actors.you,{cinematic:true});
    const scene = new Scene(), floor = .21;
    scene.add(fig.root);
    function evaluate(time) {
      fig.root.position.set(time*.13,floor,0);
      fig.head.rotation.y = Math.sin(time)*.23;
      for (const b of ["shoulder","elbow","hand"]) fig[b+cue.side].quaternion.identity();
      fig.applyWardrobe(time);
    }
    const params = {scene,spec:ctx.scene,figures:new Map([["you",fig]]),evaluate,cinematic:true,floorAt:() => floor};
    const sample = stageHats(params), hat = scene.getObjectByName(cue.id);
    const at = time => {
      evaluate(time);
      sample(time);
      hat.updateMatrixWorld(true);
      assert.ok(hat.matrixWorld.elements.every(Number.isFinite));
      return hat.matrixWorld.toArray();
    };
    const release = cue.at+(cue.mode === "remove" ? LIFT : 0);
    const mid = at(release+.3);
    at(cue.at-.01);
    assert.equal(hat.visible,false);
    at(cue.at);
    assert.equal(hat.visible,true);
    assert.ok(hat.position.distanceTo(fig.head.getWorldPosition(new Vector3())) < 1e-6);
    if (cue.mode === "remove") for (const dt of [0,.2,.4,LIFT-.001]) {
      at(cue.at+dt);
      const palm = fig["hand"+cue.side].localToWorld(new Vector3(0,-.064,0));
      assert.ok(nearestVertex(hat,palm)<.05,key+" "+dt);
    }
    at(release-.00001);
    const before = hat.visible ? hat.position.clone() : fig.head.getWorldPosition(new Vector3());
    at(release+.00001);
    assert.ok(hat.position.distanceTo(before)<.001);
    const resting = at(settleTime(cue));
    assert.ok(Math.abs(new Box3().setFromObject(hat,true).min.y-floor)<1e-6);
    assert.deepEqual(at(4),resting);
    assert.deepEqual(at(release+.3),mid);
    const back = new Scene();
    stageHats({...params,scene:back,spec:{hatMotions:[{...cue,resting:true}]},figures:new Map()});
    back.updateMatrixWorld(true);
    assert.deepEqual(back.getObjectByName(cue.id).matrixWorld.toArray(),resting);
  }
});
