import assert from "node:assert/strict";
import test from "node:test";
import { sceneClothes, clothingTrack } from "../../channel/h3/engine/wardrobe-state.js";
import { castIdentity } from "./compile/cast-identity.mjs";
import { outfitLook } from "../../channel/h3/engine/wardrobe.js";

test("precompiled damage and losses are stable across seeks and scene boundaries",()=>{
  const changes=[{scene:4,at:2,damage:4,lose:["glasses","backpack"]},{scene:2,at:1,damage:2,lose:["lanyard"]}];
  const p={id:"ana",look:"glasses, backpack",zombie:true,char:{outfit:"doctor",wardrobeEvents:changes}};
  const cast=n=>outfitLook(castIdentity(p,new Set(["ana"]),n).keys);
  assert.ok(cast(1).lanyard);
  assert.equal(cast(3).lanyard,null);
  const first=cast(4);
  const track=clothingTrack(first);
  const pack=track.watch("backpack",{visible:true});
  for (const t of [0,2,3,0,3]) {
    track.apply(t);
    assert.equal(pack.visible,t<2);
    assert.equal(!!track.glasses,t<2);
    assert.equal(track.damage.value,t<2?2:4);
  }
  assert.equal(cast(5).backpack,null);
  assert.equal(cast(5).glasses,null);
  assert.equal(cast(5).clothingDamage,4);
  assert.equal(cast(1).clothingDamage,0);
});
test("invalid damage, times and removal keys report errors",()=>{
  for(const e of [{damage:5},{damage:-1},{lose:["outfit"]},{at:-2}])
    assert.throws(()=>sceneClothes({},[{...e,scene:2}],3),RangeError);
});
