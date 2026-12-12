import test from "node:test";
import assert from "node:assert/strict";
import { ZOMBIE_STYLES, ZOMBIE_SHIRTS, zombieLook } from "../../channel/h3/engine/zombie-looks.js";
import { RIG3_VARIANTS } from "../../channel/h3/engine/rig3.js";
import { skinGeometry } from "../../channel/h3/engine/skinmesh.js";
import { castFromLook } from "./compile/lexicon.mjs";

test("the twelve silhouettes and seeded casting cover the wardrobe without replacing instructions", () => {
  const cast = (id, look="", female=false) => castFromLook(id,look,{zombie:true,female}).keys;
  const actors = Array.from({length:512},(_,i)=>cast("z"+i,"",i%3===0));
  for (const [key,n] of Object.entries({hair:12,height:5,zTone:4,zCrack:6,zTear:6})) {
    assert.equal(new Set(actors.map(a=>a[key])).size,n,key);
  }
  assert.equal(new Set(ZOMBIE_STYLES.map(a=>a[1])).size,8);
  assert.equal(new Set(ZOMBIE_SHIRTS).size,16);
  assert.equal(zombieLook(1).sleeves,"long");
  const hero = cast("one","brown bob, red hoodie, blue jeans");
  assert.equal(hero.hair,"bob");
  assert.equal(hero.hoodie,"#8a2a24");
  assert.equal(hero.shirt,undefined);
  assert.equal(hero.trousers,"#2f4f7a");
  assert.equal(cast("two","bald").hair,null);
  assert.deepEqual(cast("z0","",true),actors[0]);
});

test("six cuts are distinct, cached and bounded, and only affect torn Film cloth", () => {
  const sample=(tear,cinematic=true)=>skinGeometry("d",RIG3_VARIANTS.d,"tee",true,null,{cinematic,tear});
  const meshes=Array.from({length:6},(_,i)=>sample(i));
  for (const [i,g] of meshes.entries()) {
    assert.equal(g,sample(i));
    assert.ok(g.attributes.position.array.every(Number.isFinite));
    for (const other of meshes.slice(0,i)) assert.notDeepEqual(g.attributes.position.array,other.attributes.position.array);
  }
  assert.equal(sample(-1),sample(undefined));
  assert.equal(sample(4,false),sample(0,false));
});
