import test from "node:test";
import assert from "node:assert/strict";
import { useRigAssets } from "./joint-fixture.mjs";
import { compileLoot } from "./compile/loot.mjs";
import { sampleLoot,sceneBase } from "./loot-fixture.mjs";
import { POCKETS } from "../../channel/h3/engine/clips/loot-storage.js";
useRigAssets(["fist","hand_grip","hand_flat","hand_pinch","trousers","tee"]);
const pack = () => ({id:"pack",kit:{id:"bag"},at:{actor:"you",mount:"pack"},opening:.26});
const can = () => ({id:"a",kit:{id:"food_can",variant:"can"},fillWeight:.25,at:{actor:"you",hand:"R"}});
const step = (op,options={})=>({op,item:"a",bag:"pack",...options});
test("backpack, zip, stow, retrieve and reseek in front and on floor",async ()=>{
  for(const ground of [false,true]) {
    const cues = [step("open",ground?{position:"floor",world:[0,0,.405]}:{}),step("stow"),step("draw"),
      step("close"),step("move",{position:"back"})];
    const {frame,point,props,result,spec} = await sampleLoot({items:[pack(),can()],cues});
    const [,stow,draw] = props.itemsById.get("a").states;
    for(const t of [stow.t-.001,draw.t+.001]){
      const gap=frame(t).distanceTo(point("pack","mouth"));
      assert.ok(gap<.075,"mouth gap "+gap+" ground "+ground);
    }
    if (ground) {
      const lift=spec.actors.you.motion.segs.find(s=>s.clip==="pack_lift");
      frame(lift.t0+.55);
      assert.ok(Math.abs(point("pack","mouth").y-.386)<.001);
    }
    frame(result.end);
    assert.equal(props.itemsById.get("pack").fill,0);
    assert.equal(spec.items[0].zipKeys.at(-1)[1],0);
    frame(stow.t+.01);
    assert.equal(props.itemsById.get("pack").fill,.25);
    assert.equal(props.itemsById.get("a").wrapper.visible,false);
    if(ground) assert.ok(Math.abs(point("pack","mouth").y-.386)<.001);
  }
});
test("each pocket is reversible across a scene boundary",async ()=>{
  for(const pocket of Object.keys(POCKETS)) {
    const source=sceneBase();
    compileLoot(source,{items:[{...can(),fillWeight:.05}],cues:[step("stow",{pocket})]});
    const {props,frame,result} = await sampleLoot({items:source.lootInventory,cues:[step("draw",{pocket})]});
    frame(0);
    assert.equal(props.itemsById.get("a").wrapper.visible,false);
    frame(result.end);
    assert.equal(props.getStateAt("a",result.end).hand,"R");
  }
});
test("capacity, wrong pocket, wrong bag, closed zipper and oversized objects stop the sequence",()=>{
  for(const cues of [[step("stow")],[step("open"),step("draw")],[step("stow",{pocket:"chest"})],
    [step("draw",{pocket:"cargo"})],[step("open"),step("stow")]]) {
    assert.throws(()=>compileLoot(sceneBase(),{items:[pack(),{...can(),size:.3}],cues}),/LOOT/);
  }
  assert.throws(()=>compileLoot(sceneBase(),{items:[pack(),{...can(),fillWeight:1.05}],cues:[step("open"),step("stow")]}),/full/);
});
