import test from "node:test";
import assert from "node:assert/strict";
import { useRigAssets } from "./joint-fixture.mjs";
import { compileLoot } from "./compile/loot.mjs";
import { drawerPlan, sampleLoot, sceneBase } from "./loot-fixture.mjs";
useRigAssets(["fist","hand_grip","hand_flat","trousers","tee"]);

test("drawer follows its joint, each can reaches the bag once, seek restores it", async () => {
  const {props,frame,point,result} = await sampleLoot(drawerPlan());
  frame(0);
  const closed = point("a","grip_r");
  frame(1.5);
  assert.ok(point("a","grip_r").z-closed.z > .18);
  for (const id of ["a","b"]) {
    const [,take,store] = props.itemsById.get(id).states;
    assert.equal(take.mode,"hand");
    assert.equal(store.mode,"in_bag");
    const hand = frame(take.t-.001);
    const gap = hand.distanceTo(point(id,"grip_r"));
    assert.ok(gap < .025, id+" at drawer "+gap);
    const drop = frame(store.t-.001).distanceTo(point("bag","mouth"));
    assert.ok(drop < .075, id+" at bag "+drop);
    frame(store.t+.01);
    assert.equal(props.itemsById.get(id).wrapper.visible,false);
  }
  frame(result.end);
  assert.equal(props.itemsById.get("bag").fill,.7);
  frame(0);
  assert.equal(props.itemsById.get("bag").fill,0);
  assert.ok(closed.distanceTo(point("a","grip_r")) < 1e-6);
});
test("empty search produces no hand-off", () => {
  const p = drawerPlan(), sc = sceneBase();
  p.cues[0].items=[];
  compileLoot(sc,p);
  assert.ok(sc.actors.you.motion.segs.some(s=>s.clip==="container_empty"));
  assert.deepEqual(sc.actors.you.motion.items,[]);
});
test("invalid item, duplicate, wrong slot, occupied hand and truncation are atomic failures", () => {
  for (const mutate of [p=>p.cues[0].items=["z"],p=>p.cues[0].items=["a","a"],
    p=>p.cues[0].slot=2,p=>p.items[2].at={actor:"you",hand:"R"},p=>p.cues[0].t=29]) {
    const p = drawerPlan(), sc = sceneBase();
    mutate(p);
    assert.throws(()=>compileLoot(sc,p),/LOOT/);
    assert.deepEqual(sc,sceneBase());
  }
});

test("S3 narration takes the named item from a drawer and packs the same ID", async () => {
  const {compileSurvival} = await import("./compile/survival.mjs");
  const sc = sceneBase(), plan = drawerPlan();
  sc.items = [...plan.items,{id:"hammer",attach:[{t:0,mode:"hand",actor:"you",hand:"R"}]}];
  sc.placedItems = plan.fixtures;
  sc.actors.you.motion.start = {pos:[0,.78],yaw:Math.PI};
  const L = ["You open the top drawer","You take a can from the drawer","You put it in the bag"]
    .map((text,i)=>({a:i*3,b:i*3+2.8,text}));
  compileSurvival({scene:sc,world:{},people:[{id:"you"}],L,D:12});
  assert.equal(sc.items.at(-1).attach.at(-1).mode,"stow");
  sc.items = sc.items.filter(it=>it.kit);
  const {props} = await sampleLoot(null,sc);
  assert.equal(props.getStateAt("a",2).mode,"place");
  assert.equal(props.getStateAt("a",5).mode,"hand");
  assert.equal(props.getStateAt("a",8).bag,"bag");
  assert.equal(props.getStateAt("b",8).mode,"place");
});
