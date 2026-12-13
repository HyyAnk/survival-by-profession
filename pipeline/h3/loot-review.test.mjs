import test from "node:test";
import assert from "node:assert/strict";
import { getClip } from "../../channel/h3/engine/clips/index.js";
import { CONTAINER_CLIPS } from "../../channel/h3/engine/clips/loot-container.js";
import { STORAGE_CLIPS } from "../../channel/h3/engine/clips/loot-storage.js";
import { PICKUP_CLIPS } from "../../channel/h3/engine/clips/loot-pickup.js";
import { REACTION_CLIPS } from "../../channel/h3/engine/clips/loot-reactions.js";
import { sampleClipFlat } from "../../channel/h3/engine/motion.js";
import { supplyRun } from "./loot-demo.mjs";
import { sampleLoot,drawerPlan,sceneBase } from "./loot-fixture.mjs";
import { useRigAssets } from "./joint-fixture.mjs";
import { compileLoot } from "./compile/loot.mjs";

useRigAssets(["fist","hand_grip","hand_flat","hand_pinch","trousers","tee"]);
test("all four groups register unique clips and sample finite joint values at 60 Hz",()=>{
  const clips = [...CONTAINER_CLIPS,...STORAGE_CLIPS,...PICKUP_CLIPS,...REACTION_CLIPS];
  assert.equal(new Set(clips.map(c=>c.name)).size,clips.length);
  assert.equal(clips.length,59);
  for (const {name,dur} of clips) {
    const clip = getClip(name);
    const steps = Math.ceil(dur*60);
    for(let i=0;i<=steps;i++) assert.ok(sampleClipFlat(clip,i/steps).every(Number.isFinite),name+" at "+i);
  }
});
test("the eight-shot supply run preserves visibility, contact and inventory over all 870 frames",async ()=>{
  const {scene} = supplyRun();
  const {props,frame,point} = await sampleLoot(null,scene);
  const snapshot = t => {
    frame(t);
    const held = [];
    for (const entry of props.entries) {
      const {mode,hand} = entry.active;
      assert.equal(entry.wrapper.visible,!["in_bag","in_pocket"].includes(mode));
      if (mode==="hand") held.push(hand);
    }
    assert.equal(held.length,new Set(held).size);
    return [props.itemsById.get("pack").fill,...point("pack","mouth").toArray()];
  };
  const samples = Array.from({length:scene.duration*30},(_,i)=>snapshot(i/30));
  assert.equal(samples.at(-1)[0],.55);
  for (let i=samples.length-1;i>=0;i-=7) assert.deepEqual(snapshot(i/30),samples[i]);
  assert.equal(scene.camera.shots.length,8);
  assert.deepEqual(scene.lootInventory.map(i=>i.id).sort(),["pack","tin","water"]);
});
test("container can feed an open wearable pack, ground bags stay behind",async ()=>{
  const plan = drawerPlan();
  plan.items[0].at={actor:"you",mount:"pack"};
  const sc=sceneBase();
  const {inventory}=compileLoot(sc,plan);
  assert.equal(inventory.a.item,"bag");
  assert.equal(inventory.b.item,"bag");
  assert.equal(sc.actors.you.motion.segs.filter(s=>s.clip==="pack_open").length,1);
  const next=sceneBase();
  compileLoot(next,{items:sc.lootInventory,cues:[{op:"move",bag:"bag",position:"floor",world:[0,0,.41]}]});
  assert.deepEqual(next.lootInventory,[]);
});
