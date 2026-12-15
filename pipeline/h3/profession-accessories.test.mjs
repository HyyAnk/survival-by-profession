import assert from "node:assert/strict";
import test from "node:test";
import { accessoryRoles, HEADWEAR, REMOVABLE } from "../../channel/h3/engine/wardrobe-accessories.js";
import { outfitLook } from "../../channel/h3/engine/wardrobe.js";
import { createFigure3 } from "../../channel/h3/engine/rig3.js";
import { castFromLook } from "./compile/lexicon.mjs";
import { castIdentity } from "./compile/cast-identity.mjs";
import { installRigAssets } from "./headless-rig.mjs";
import { carryCharacters } from "./part/characters.mjs";

const examples = [
  ["police officer", "navy police cap", "peakedCap", "identity"],
  ["chef", "white chef's hat", "chefHat", "identity"],
  ["airline pilot", "black pilot’s cap", "peakedCap", "identity"],
  ["firefighter", "red firefighter helmet", "hardhat", "protective"],
];
const cast = (look, char = {}, scene = 1, job) => castIdentity(
  {id:"you", protagonist:true, look, char}, new Set(["you"]), scene, job
).keys;

test("occupational headwear resolves without inventing clothing or timing a removal", () => {
  for (const [job, look, slot, purpose] of examples) {
    const actor = cast(look, {}, 100, job);
    assert.ok(actor[slot]);
    assert.deepEqual(actor.accessoryRoles, {[slot]:purpose});
    assert.equal(actor.wardrobeEvents, undefined);
    assert.equal(actor.outfit, undefined);
    assert.deepEqual(castFromLook("you", look).missed, []);
    assert.equal(cast("", {}, 1, job)[slot], undefined);
  }
  assert.equal(cast("toque blanche").chefHat, "#f4f1e7");
  assert.equal(cast("yellow fire helmet").hardhat, "#c9a63a");
  assert.equal(cast("flight helmet", {}, 1, "pilot").accessoryRoles.helmet, "protective");
});

test("the same slot takes its purpose from the job and the actual piece", () => {
  assert.equal(cast("cap", {}, 1, "police_officer").accessoryRoles.cap, "identity");
  assert.equal(cast("baseball cap", {}, 1, "police officer").accessoryRoles.cap, "utility");
  assert.equal(cast("cap", {}, 1, "gardener").accessoryRoles.cap, "utility");
  assert.equal(cast("safety glasses").accessoryRoles.glasses, "protective");
  assert.deepEqual(cast("glasses, apron, tie, backpack, lanyard").accessoryRoles, {
    glasses:"essential", apron:"restrictive", tie:"restrictive", backpack:"utility", lanyard:"restrictive",
  });
  const person = {id:"ann", look:"cap", char:{role:"supporting", who:"pilot"}};
  assert.equal(castIdentity(person, new Set()).keys.accessoryRoles.cap, "identity");
  assert.equal(castIdentity({...person,char:{role:"extras"}}, new Set()).keys.accessoryRoles, undefined);
  assert.deepEqual(accessoryRoles(outfitLook({outfit:"fireCrew"})), {
    hardhat:"protective", jacket:"protective", shoes:"protective",
  });
  assert.deepEqual(accessoryRoles({}), {});
  assert.deepEqual(Object.keys(accessoryRoles(Object.fromEntries(REMOVABLE.map(k => [k,true])))).sort(),
    [...REMOVABLE].sort());
});

test("hair identity is independent of the covering, including authored baldness", () => {
  for (const opts of [{}, {female:true}, {zombie:true}, {zombie:true,female:true}]) {
    const bare = castFromLook("kira", "", opts).keys;
    for (const name of ["cap","peaked cap","toque","beanie","hard hat","helmet"]) {
      const look = castFromLook("kira", name, opts).keys;
      assert.equal(look.hair, bare.hair);
      assert.equal(look.hairColor, bare.hairColor);
      assert.equal(castFromLook("kira", name + ", bald", opts).keys.hair, null);
    }
  }
  assert.equal(cast("toque, brown bob").hair, "bob");
  assert.equal(cast("toque, brown bob").hairColor, "#4a3426");
});

test("a custom hat stays off after an absence, including when the uniform has a default cap", () => {
  const char = {outfit:"security", wardrobeEvents:[{scene:1,at:1,lose:["chefHat"]}]};
  const stage = (n, present) => ({
    scene:{duration:2,compiled:{scene:n,lines:[]}, actors:present ? {you:{}} : {}},
    cast:{actors:present ? {you:cast("toque", char, n)} : {}},
  });
  const last = stage(3,true);
  const records = carryCharacters([stage(1,true),stage(2,false),last],["you"],[]);
  assert.equal(records[2].before.you.look.chefHat,null);
  const next = outfitLook(last.cast.actors.you);
  assert.ok(HEADWEAR.every(key => !next[key]));
  assert.ok(!next.accessoryRoles?.chefHat);
  assert.equal(next.hair, records[0].before.you.look.hair);
});

test("real rig swaps all hat meshes for hair at the cue and reverses on seek", async t => {
  t.after(await installRigAssets([]));
  const visibleColours = figure => {
    const colours = new Set();
    figure.head.traverseVisible(m => { if (m.material?.color) colours.add(m.material.color.getHexString()); });
    return colours;
  };
  for (const key of HEADWEAR) {
    for (const hair of [undefined, null, "braid"]) {
      const cfg = {[key]:"#119977",hairColor:"#a64326",wardrobeEvents:[{at:1,lose:[key]}]};
      if (hair !== undefined) cfg.hair = hair;
      const figure = createFigure3(cfg, {cinematic:true});
      for (const at of [0,1,2,.5]) {
        figure.applyWardrobe(at);
        const colours = visibleColours(figure);
        assert.equal(colours.has("119977"),at<1,key);
        assert.equal(colours.has("a64326"),at>=1 && hair !== null,key);
      }
    }
  }
});
