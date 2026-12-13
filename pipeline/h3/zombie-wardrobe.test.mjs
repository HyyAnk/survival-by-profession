import assert from "node:assert/strict";
import test from "node:test";
import { OUTFITS, outfitLook } from "../../channel/h3/engine/wardrobe.js";
import { rigAssetsFor } from "../../channel/h3/engine/assets.js";
import { castFromLook } from "./compile/lexicon.mjs";

test("each outfit is deterministic and shared by people and the turned", () => {
  for (const outfit of Object.keys(OUTFITS)) {
    const live = outfitLook({outfit});
    assert.deepEqual(outfitLook({...live}),live);
    assert.deepEqual(outfitLook({outfit,zombie:true}),{...live,zombie:true});
    assert.deepEqual(castFromLook("one","",{outfit}).keys.outfit,outfit);
    assert.deepEqual(castFromLook("one","",{outfit,zombie:true}).keys.outfit,outfit);
  }
  assert.throws(()=>outfitLook({outfit:"missing"}),RangeError);
  assert.ok(rigAssetsFor([["pat",{outfit:"maintenance",zombie:true}]]).includes("coverall"));
});

test("specific clothing words identify both the uniform and its accessories", () => {
  for (const [look,outfit] of [["blue scrubs","nurse"],["patient gown","patient"],["lab coat","doctor"],
    ["firefighter turnout","fireCrew"],["office skirt","blouse"],["pajamas","pajamas"]]) {
    const c=castFromLook("a",look,{zombie:true});
    assert.deepEqual(c.missed,[]);
    assert.equal(c.keys.outfit,outfit);
  }
  const scrubs=castFromLook("a","blue scrubs").keys;
  assert.equal(scrubs.shirt,scrubs.trousers);
  assert.equal(scrubs.shirt,"#2f4f7a");
});

test("authored colours, outerwear, bald heads and removed accessories win", () => {
  const look=outfitLook({outfit:"security",tie:null,shirt:"#fff",helmet:"#444"});
  assert.equal(look.tie,null);
  assert.equal(look.peakedCap,undefined);
  assert.equal(look.shirt,"#fff");
  const c=castFromLook("one","bald, red hoodie",{outfit:"commuter"}).keys;
  assert.equal(c.hair,null);
  assert.equal(c.hoodie,"#8a2a24");
  assert.equal(c.jacket,undefined);
});
