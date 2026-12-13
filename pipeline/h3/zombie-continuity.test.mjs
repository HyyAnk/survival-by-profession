import test from "node:test";
import assert from "node:assert/strict";
import { castIdentity, livingRoster } from "./compile/cast-identity.mjs";
import { rigAssetsFor } from "../../channel/h3/engine/assets.js";

test("a named survivor retains the whole look in a separately compiled zombie scene", () => {
  const scene = state => ({cast:{cast:{items:[{who:"Mia",state}]}}});
  const ids = livingRoster([scene("turned"),scene("healthy")], w=>w.toLowerCase(), s=>s==="turned");
  const p = {id:"mia",char:{},female:true,look:"black bob, glasses, white coat, blue trousers, lanyard"};
  const live = castIdentity(p,ids).keys;
  const dead = castIdentity({...p,zombie:true,handoffPalette:{height:0.9,look:{hoodie:"#abc"}}},ids).keys;
  assert.deepEqual(dead,{...live,expr:"dead_snarl",zombie:true,turned:true,clothingDamage:0});
  assert.ok(rigAssetsFor([["mia",dead]]).includes("coat"));
  assert.ok(dead.glasses && dead.lanyard);
});

test("background extras do not inherit named people and helmets survive casting", () => {
  const ids=new Set(["pat"]);
  const dead=castIdentity({id:"pat",zombie:true,look:"yellow helmet, navy overalls"},ids).keys;
  assert.ok(dead.helmet && dead.overalls && !dead.turned);
  const look={hair:"bob",shirt:"#742928",height:1.02};
  assert.equal(castIdentity({id:"x",zombie:true,handoffPalette:{look}},ids).keys.shirt,look.shirt);
});
