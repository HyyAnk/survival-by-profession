import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "../../../channel/h3/vendor/three.module.js";
import { exteriorFrame, movingExterior, vesselSpec } from "../../../channel/h3/engine/venue-vessel.js";
import { planLayout, shellFrom } from "../compile/building-plan.mjs";
import { buildSet } from "../compile/set.mjs";
import { planIssues } from "./gates.mjs";
import { spatialPlan } from "./site-plan.mjs";
import { encloses } from "./lot-geometry.mjs";

const room = (id,kind,rect,extra={}) => ({id,kind,rect,words:[id,id+" bay",id+" door",id+" room"],...extra});
const link = (a,b) => ({id:a+"_"+b,between:[a,b]});
const campus = {
  site:{buildings:[{id:"main",rect:[-6,0,6,8]},{id:"annex",rect:[-6,15,6,22]}]},
  rooms:[room("entry","lobby",[-6,0,2,8],{building:"main"}),room("steps","stair_core",[2,0,6,8],{building:"main"}),
    room("path","grounds",[-6,8,6,15]),room("office","office",[-6,15,6,22],{building:"annex"}),
    room("steps_b1","stair_core",[2,0,6,8],{floor:-1,building:"main"}),room("passage","tunnel",[-6,0,2,8],{floor:-1,building:"main"})],
  links:[{...link("entry","outside"),at:0},link("entry","path"),link("office","path"),link("entry","steps"),link("steps_b1","passage")],
  verticalLinks:[{id:"steps_up",kind:"stairs",between:["steps_b1","steps"]}],
};
const anchor = {lot:"A",layout:"BEL_downtown_w5",threshold:[20,5,30],facingDeg:180,omit:{places:[1]}};
const shell = shellFrom(anchor,{blocks:{version:2},lots:[{id:"A",poly:[[12,30],[28,30],[28,55],[12,55]]}]},campus);
const context = {category:"office",shell};
const make = p => spatialPlan(p,context);
const worldAt = (plan,roomId) => buildSet(planLayout(plan,{roomId}),{cityAnchor:anchor}).world;

test("a W5 lot without a mass hosts distinct buildings, connecting grounds and basement", () => {
  assert.equal(shell.source,"W5");
  const plan=make(campus);
  assert.deepEqual(planIssues(plan),[]);
  const path=worldAt(plan,"path");
  assert.deepEqual(path.city.omit,{lots:["A"],siteProps:true});
  assert.deepEqual(path.city.origin,[20,30]);
  assert.deepEqual(path.city.paving,[[-6,8,6,15]]);
  assert.ok(path.prefabs.some(p=>p.id==="path_surface"));
  assert.equal(path.storey.elevation,0);
  const tunnel=worldAt(plan,"passage");
  assert.equal(tunnel.storey.elevation,-3.6);
  assert.ok(!tunnel.city && !tunnel.sky && !tunnel.outdoor && tunnel.underground);
  assert.ok(!tunnel.lights.some(l=>l.type==="directional"));
  assert.ok(tunnel.lights.some(l=>l.type==="point"));
  assert.ok(tunnel.prefabs.some(p=>p.id==="lining_passage"));
  assert.ok(worldAt(plan,"steps_b1").prefabs.some(p=>p.type==="stairs"));
});

test("footprints, room links, portals and level transitions reject invalid inputs", () => {
  assert.equal(encloses([[0,0],[10,0],[10,10],[8,10],[8,9],[7,9],[7,10],[0,10]],[0,0,10,10]),false);
  const verify = (mutate,pattern) => {
    const p = structuredClone(campus);
    mutate(p);
    assert.throws(()=>make(p),pattern);
  };
  verify(p=>p.site.buildings[0].rect[0]=-9,/Outside atlas lot/);
  verify(p=>p.rooms[0].rect[0]=-9,/outside its building/);
  verify(p=>p.links[0].between.push("office"),/endpoints/);
  verify(p=>p.links.pop(),/No entrance/);
  verify(p=>p.windows=[{id:"a",room:"entry",at:69}],/Window exceeds/);
  verify(p=>p.windows=[{id:"a",room:"passage",at:0}],/Invalid window/);
  verify(p=>p.rooms[4].rect[3]=7,/Misaligned/);
});

test("deck, aircraft, static platform and repeatable inverse H3 vehicle frames", () => {
  for (const [kind,type] of [["ship","cruise_ship"],["aircraft","airliner"],["platform",null]]) {
    const vessel = vesselSpec({kind,...(type ? {vehicle:{type,path:[{t:0,pos:[0,0]},{t:8,pos:[0,50]}]}} : {})});
    const plan = make({vessel,rooms:[room("inside",kind==="aircraft" ? "cabin" : "deck",[-3,0,3,12])],links:[link("inside","outside")]});
    const scene = new THREE.Scene();
    const world = worldAt(plan,"inside");
    assert.ok(!world.city);
    assert.ok(world.prefabs.some(p=>p.type==="aircraft_cabin" || p.id==="inside_rails"));
    assert.ok(!world.outdoor || !world.prefabs.some(p=>p.type==="hinged_door"));
    const seek = movingExterior(scene,world.vessel);
    seek(0);
    const frame = scene.getObjectByName("venue-exterior");
    const first = frame.matrixWorld.clone();
    seek(4);
    assert.equal(first.equals(frame.matrixWorld),!type);
    const { position,quaternion } = exteriorFrame(world.vessel,4);
    assert.ok(frame.position.equals(position) && frame.quaternion.equals(quaternion));
    seek(0);
    assert.ok(first.equals(frame.matrixWorld));
  }
  assert.throws(()=>vesselSpec({kind:"aircraft",vehicle:{type:"cruise_ship"}}),/type/);
  assert.throws(()=>vesselSpec({kind:"ship",vehicle:{type:"big_boat",path:[]}}),/keyframes/);
});

test("a packed vessel can span decks and a mixed site only moves the designated interior", () => {
  const vessel={kind:"ship",vehicle:{type:"cruise_ship",path:[{t:0,pos:[0,0]}]}};
  const decks=make({vessel,floors:8,rooms:[{id:"entry",kind:"lobby",floor:0},{id:"lounge",kind:"atrium",span:8}]});
  assert.equal(decks.floors.length,8);
  assert.equal(worldAt(decks,"lounge_gallery_f7").vessel.elevation,25.2);
  const site=make({...campus,vessel:{...vessel,building:"annex"}});
  assert.ok(!worldAt(site,"entry").vessel);
  assert.ok(worldAt(site,"office").vessel);
});
