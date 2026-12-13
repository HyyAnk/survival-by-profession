import test from "node:test";
import assert from "node:assert/strict";
import { useRigAssets } from "./joint-fixture.mjs";
import { sampleLoot,sceneBase } from "./loot-fixture.mjs";
import { compileLoot } from "./compile/loot.mjs";
import { Vector3 } from "../../channel/h3/vendor/three.module.js";
import { FIST } from "../../channel/h3/engine/items.js";
import { PICKUP_CLIPS } from "../../channel/h3/engine/clips/loot-pickup.js";
useRigAssets(["fist","hand_grip","hand_flat","hand_pinch","trousers","tee"]);
function plan(style, y=0) {
  const pair = ["long","heavy"].includes(style);
  const kit = {id:pair?"plank":"food_can"};
  return {items:[{id:"a",kit,at:{world:[0,y,0,pair?-Math.PI/2:0]}}],cues:[{op:"pickup",item:"a",style}]};
}
test("every floor pickup touches its real grip before the item switches to hand",async ()=>{
  for (const c of PICKUP_CLIPS) {
    const style = c.name.slice("loot_pick_".length);
    const {fig,frame,props,point}=await sampleLoot(plan(style));
    const t=props.itemsById.get("a").states[1].t;
    assert.ok(frame(t-.001).distanceTo(point("a","grip_r"))<.02,style);
    frame(t+.001);
    if (style==="long" || style==="heavy") {
      const left=fig.handL.localToWorld(new Vector3(...FIST.L));
      assert.ok(left.distanceTo(point("a","grip_l"))<.02,style);
    }
    assert.equal(props.getStateAt("a",t).mode,"hand");
  }
});
test("surface height, size and posture drive selection",async ()=>{
  for (const [height,name] of [[.53,"take_low"],[.92,"take_braced"],[1.65,"take_high"]]) {
    const {frame,props,point,spec}=await sampleLoot(plan(undefined,height));
    assert.equal(spec.actors.you.motion.segs[0].clip,name);
    const t=props.itemsById.get("a").states[1].t;
    assert.ok(frame(t-.001).distanceTo(point("a","grip_r"))<.02);
  }
  for(const [meta,cue,style] of [[{size:.05},{},"pinch"],[{size:.9},{},"long"],[{massKg:9},{},"heavy"],
      [{},{posture:"kneel"},"kneel"],[{},{inspect:true},"inspect"]]) {
    const p=plan(),sc=sceneBase();
    Object.assign(p.items[0],meta);
    Object.assign(p.cues[0],cue);
    compileLoot(sc,p);
    assert.equal(sc.actors.you.motion.segs[0].clip,"loot_pick_"+style);
  }
});
test("multiple pickups keep both IDs and a two-hand lift rejects a busy support hand",async ()=>{
  const p=plan();
  p.items[0].massKg=9;
  p.items.push({id:"b",kit:{id:"bottle"},at:{world:[.22,0,0]}},{id:"bag",kit:{id:"bag",variant:"tote"},at:{actor:"you",hand:"L"}});
  p.cues=[{op:"pickup",items:["a","b"],bag:"bag"}];
  const {props,result,frame,spec}=await sampleLoot(p);
  assert.equal(spec.actors.you.motion.segs[0].clip,"loot_pick_quick");
  frame(result.end);
  assert.equal(props.itemsById.get("bag").fill,.7);
  assert.equal(props.getStateAt("b",result.end).bag,"bag");
  p.cues[0].style="long";
  assert.throws(()=>compileLoot(sceneBase(),p),/holds bag/);
});
