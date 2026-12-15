import test from "node:test";
import assert from "node:assert/strict";
import { wardrobeProfile, outfitAt } from "../../channel/h3/engine/wardrobe-context.js";
import { wardrobeForGroup, wardrobeForPerson } from "./compile/cast-wardrobe.mjs";
import { castIdentity } from "./compile/cast-identity.mjs";
import { rigAssetsFor } from "../../channel/h3/engine/assets.js";
import { crowdWardrobe,memberLook } from "../../channel/h3/engine/crowd-wardrobe.js";
import { FILM_VARIANTS } from "../../channel/h3/engine/crowd-instanced.js";
import { compileCrowds } from "../../channel/h3/engine/crowd-sim.js";

test("unlisted venues give individual living extras stable, varied clothing and hair", () => {
  const actor = (i, changes = {}) => {
    const p = { id: "more_in_the_lobby" + (i + 1), groupNoun: "more in the lobby", groupIndex: i, ...changes };
    p.outfit = wardrobeForPerson(p, "aquatics", "lobby");
    return castIdentity(p, new Set(["you"])).keys;
  };
  const rows = Array.from({ length: 12 }, (_, i) => actor(i));
  assert.equal(new Set(rows.map(k => k.outfit)).size, 4);
  assert.ok(new Set(rows.map(k => k.hair)).size >= 6);
  assert.ok(new Set(rows.map(k => k.shirt ?? k.hoodie ?? k.jacket)).size >= 6);
  assert.ok(new Set(rows.map(k => k.hairColor)).size >= 4);
  for (let i = 11; i >= 0; i--) assert.deepEqual(actor(i), rows[i]);
  assert.equal(actor(0, { groupNoun: "officers" }).outfit, "duty");
  assert.equal(actor(1, { extraName: "a guard" }).outfit, "security");
  assert.equal(actor(2, { groupNoun: "nurses" }).outfit, "nurse");
  const authored = actor(3, { look: "black bob, red hoodie" });
  assert.deepEqual([authored.hair, authored.hoodie], ["bob", "#8a2a24"]);
  assert.equal(actor(4, { protagonist: true, id: "you" }).outfit, undefined);
  assert.equal(actor(5, { char: { id: "ray" } }).outfit, undefined);
  assert.equal(actor(6, { zombie: true }).outfit, undefined);
  const look = { hair: "braid", shirt: "#678798" };
  assert.deepEqual(actor(7, { handoffPalette: { look } }), { ...look, expr: "grim" });
});

test("a large living crowd uses bounded film variants and keeps its look at handoff", () => {
  const group = wardrobeForGroup({ living: true, noun: "spectators" }, "aquatics", "lobby");
  assert.deepEqual(group, { wardrobe: "civilian" });
  assert.deepEqual(wardrobeForGroup({ living: false, noun: "dead" }, "aquatics", "lobby"), {});
  const crowd = { ...group, id: "spectators", kind: "living", count: 48, spawn: { box: [-6,-6,6,6] },
    handoffs: [{ actor: "p", at: 1, member: 4 }] };
  const sim = compileCrowds({ sceneSpec: { duration: 2, crowds: [crowd] }, world: {} });
  const { identities, variants } = crowdWardrobe(sim.members, FILM_VARIANTS, true);
  assert.equal(new Set(sim.members.map(m => m.outfit)).size, 4);
  assert.ok(new Set(identities.map(i => i.look.hair)).size >= 4);
  assert.ok(variants.living.length <= FILM_VARIANTS.living.length + 8);
  assert.equal(sim.handoffPose("p").look.hair, identities[4].look.hair);
  assert.equal(sim.handoffPose("p").look.outfit, sim.members[4].outfit);
});

test("crowd-only builds load the wardrobe and promotion keeps the actual member's cut, face and colour",()=>{
  const sceneSpec={duration:2,crowds:[{id:"ER",outfit:"doctor",count:18,spawn:{box:[-4,-4,4,4]},
    handoffs:[{actor:"p",at:1,member:3}]}]};
  const assets=rigAssetsFor([],sceneSpec);
  assert.ok(assets.includes("coat") && assets.includes("lanyard"));
  const sim=compileCrowds({sceneSpec,world:{}});
  const m=sim.members[3], handoff=sim.handoffPose("p");
  const {variants,identities}=crowdWardrobe(sim.members,FILM_VARIANTS,true);
  assert.equal(variants.dead.length,FILM_VARIANTS.dead.length+2);
  assert.equal(new Set(identities.map(a=>a.look.zMouth)).size,2);
  assert.equal(new Set(identities.map(a=>a.look.hair)).size,2);
  assert.deepEqual(handoff.look,memberLook(m));
  assert.equal(handoff.look.coat,m.shirt);
  assert.equal(handoff.look.zMouth,identities[3].look.zMouth);
  assert.equal(handoff.look.hair,variants.dead[identities[3].vi].hair);
  assert.equal(handoff.look.height,m.height);
});

test("room-level mixes have exact weights over 100 deterministic background identities",()=>{
  for(const [cat,room,role,count] of [
    ["hospital","ward","patient",55],["hospital","nurses_station","nurse",55],
    ["hospital","lobby","everyday",33],["hospital","","doctor",15],["fire_station","engine_bay","fireCrew",38],
    ["fire_station","bunks","duty",42],["office","conference","executive",40],["office","lobby","security",24],
    ["residential","bedroom","pajamas",35],["residential","kitchen","casual",20]]) {
    const profile=wardrobeProfile(cat,room);
    const sample=Array.from({length:100},(_,i)=>outfitAt(profile,"x",i));
    assert.equal(sample.filter(x=>x===role).length,count);
  }
  assert.equal(wardrobeProfile("street","ward"),null);
  assert.throws(()=>outfitAt("bad","x"),RangeError);
});

test("a person's role or an authored look has priority over the room",()=>{
  assert.deepEqual(wardrobeForGroup({noun:"zombie nurses"},"office","lobby"),{outfit:"nurse"});
  assert.deepEqual(wardrobeForGroup({noun:"dead",look:"red hoodie"},"hospital","ward"),{});
  assert.equal(wardrobeForPerson({id:"a",char:{who:"doctor"}},"fire_station","garage"),"doctor");
  assert.equal(wardrobeForPerson({id:"a",char:{who:"doctor"},look:"black bob, glasses"},"office","lobby"),"doctor");
  assert.equal(wardrobeForPerson({id:"a",char:{}},"hospital","ward"),undefined);
  assert.equal(wardrobeForPerson({id:"a",groupNoun:"patients"},"office","lobby"),"patient");
});

test("the same living and dead group retains room assignments across seeks and member overrides",()=>{
  const members=Array.from({length:12},(_,i)=>({pos:[0,i],...(i===3?{outfit:"executive",shirt:"#a23456"}:{})}));
  const sim=living=>compileCrowds({world:{},sceneSpec:{duration:1,crowds:[{id:"triage",living,members,wardrobe:"ward"}]}});
  const a=sim(true), b=sim(false);
  const looks=s=>s.members.map(m=>[m.outfit,m.shirt,m.trousers]);
  const initial=looks(a);
  assert.deepEqual(initial,looks(b));
  assert.equal(initial[3][0],"executive");
  assert.equal(initial[3][1],"#a23456");
  for(const t of [0.95,0.1,0.87]) b.evalMember(3,t);
  assert.deepEqual(initial,looks(b));
});
