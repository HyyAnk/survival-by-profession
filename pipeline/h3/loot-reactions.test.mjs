import test from "node:test";
import assert from "node:assert/strict";
import { sampleLoot,sceneBase } from "./loot-fixture.mjs";
import { useRigAssets } from "./joint-fixture.mjs";
import { compileLoot } from "./compile/loot.mjs";
useRigAssets(["fist","hand_grip","hand_flat","hand_pinch","trousers","tee"]);
const can = {id:"a",kit:{id:"food_can"},at:{actor:"you",hand:"R"}};
test("non-release performances preserve inventory at every sample",async ()=>{
  const cues=["watch","listen","hurry","choose","examine","full","disappointed"].map(mood=>({op:"react",mood}));
  const {props,frame,result}=await sampleLoot({items:[can],cues});
  for(let t=0;t<result.end;t+=1/30) {
    assert.ok(frame(t).toArray().every(Number.isFinite));
    assert.equal(props.getStateAt("a",t).mode,"hand");
  }
});
test("drop leaves the actual grip, accelerates and returns to exactly the same point on seek",async ()=>{
  const cue={op:"react",mood:"fumble",item:"a",world:[-.29,0,.38]};
  const {props,frame,point,result}=await sampleLoot({items:[can],cues:[cue]});
  const t=props.itemsById.get("a").states[1].t;
  const sample = t => {frame(t);return point("a","grip_r");};
  const before=sample(t-.0001),release=sample(t),mid=sample(t+.2),end=sample(result.end);
  assert.ok(before.distanceTo(release)<.005,"jump "+before.distanceTo(release));
  assert.ok(Math.abs(release.y-mid.y-.1962)<.001);
  assert.ok(end.y<.1 && end.y>0);
  assert.ok(sample(t+.2).distanceTo(mid)<1e-7);
  assert.equal(result.inventory.a.world[2],.38);
  assert.throws(()=>compileLoot(sceneBase(),{items:[{...can,at:{world:[0,0,0]}}],cues:[cue]}),/not held/);
});
