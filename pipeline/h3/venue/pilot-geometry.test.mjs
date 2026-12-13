import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildSet } from "../compile/set.mjs";
import { dressStage } from "../compile/dressing.mjs";
import { dressingIssues } from "./gates.mjs";
import { fitStorey } from "./storey-geometry.mjs";
import { previewVenue } from "../../../channel/h3/engine/venue-environment.js";
import { compileComponent, installComponent } from "./components.mjs";

const room = { id:"bay", rect:[-1.8,0,1.8,7.2], furnish:false };
const makeWorld = () => ({ rooms:{ bay:{ box:[[-1.8,0,0],[1.8,3.05,7.2]] } }, prefabs:[] });
function poolFile(t) {
  const dir = mkdtempSync(join(tmpdir(),"h3-geometry-"));
  t.after(() => rmSync(dir,{recursive:true,force:true}));
  return join(dir,"pool.json");
}

test("an outdoor venue receives room dressing and state while a legacy outdoor stage stays untouched", t => {
  const world = { ...makeWorld(),outdoor:true };
  assert.equal(dressStage({world}).skipped,"outdoor or no rooms");
  assert.deepEqual(world.prefabs,[]);
  world.venueId = "police_station";
  const prop = { id:"garden_box",type:"trash_bin",pos:[1,0,3] };
  const result = dressStage({ world,file:poolFile(t),venuePatch:{add:[prop]} });
  assert.ok(result.pool > 0);
  assert.ok(world.prefabs.some(p=>p.id==="dress_floor_bay"));
  assert.ok(world.prefabs.some(p=>p.id===prop.id));
});

test("custom rooms reserve their own floor and odd-length skirting joins without overlap", t => {
  const {world} = buildSet({ category:"office",plan:true,venueId:"police_station",
    zones:[{...room,at:[0,3.6],size:[3.6,7.2],plan:true,openSide:"none"}],
    doors:[{id:"entry",between:["bay","outside"],kind:"hinged",wall:"back",at:0,width:1}] });
  assert.ok(!world.prefabs.some(p=>p.id==="set_bin"));
  dressStage({world,file:poolFile(t)});
  const strips = world.prefabs.flatMap(p=>p.parts||[]).filter(p=>p.id.startsWith("sk_bay_"));
  assert.ok(strips.length>=5);
  assert.deepEqual(dressingIssues({ ...world,prefabs:[{type:"dressing",parts:strips}] },room),[]);
});

function core(kind, connections) {
  const world = makeWorld(), storey = { rooms:[{...room,kind}],height:3.2,level:0,connections };
  fitStorey({storey,planBox:room.rect},world,new Map());
  return world;
}

test("consecutive flights leave their foot and head accessible, with a top guard and flush returns", () => {
  const down = { between:["cellar","bay"] }, up = { between:["bay","landing"] };
  const through = core("stair_core",[down,up]), top = core("stair_core",[down]);
  const guards = world => world.prefabs.find(p=>p.id==="structure_bay").colliders;
  const [x,,z] = through.prefabs.find(p=>p.id==="bay_up").from;
  const across = ({p,s}) => Math.abs(p[0]-x)<s[0]/2 && Math.abs(p[2]-z)<s[2]/2 && p[1]<1.8;
  assert.ok(!guards(through).some(across));
  assert.ok(guards(top).some(across));
  through.prefabs.push({id:"entry",type:"hinged_door",pos:[-1.8,0,.8],width:.94,rotY:Math.PI/2});
  assert.deepEqual(dressingIssues(through,room),[]);
  assert.deepEqual(dressingIssues(top,room),[]);
});

test("the lift facade clears the skirting and raised side-wall trim", () => {
  const world = core("lift_core",[]);
  world.prefabs.push({type:"dressing",parts:[
    {id:"sk",k:"box",p:[0,.05,7.2-.117],s:[3.4,.1,.022]},
    ...[-1,1].map(side=>({id:"trim_"+side,k:"box",p:[side*(1.8-.165),2.51,3.6],s:[.042,.125,6.82]})),
  ]});
  assert.deepEqual(dressingIssues(world,room),[]);
});

test("a barricade fits around its neighbour and still reports foreign colliders on a locked door", () => {
  const clean = makeWorld();
  clean.prefabs.push({id:"entry",type:"hinged_door",pos:[0,0,0],width:.96,rotY:0},
    {id:"side",type:"gym_double_doors",pos:[-1.8,0,6.28],width:1.72,rotY:-Math.PI/2},
    {id:"rear",type:"gym_double_doors",pos:[-.15,0,7.2],width:1.8,rotY:Math.PI});
  const world = previewVenue(clean,{state:"barricaded"});
  const group = world.prefabs.find(p=>p.id==="rear_boards");
  assert.ok(group.parts.every(p=>p.p[2]>7.2));
  assert.deepEqual(dressingIssues(world,room),[]);
  const entry = world.prefabs.find(p=>p.id==="entry_boards");
  assert.ok(entry.colliders.every(c=>c.p[2]>0 && c.barricadeFor==="entry"));
  entry.colliders[0].barricadeFor = "side";
  group.colliders.push({p:[-.15,.42,7],s:[.25,.8,.4]});
  assert.deepEqual(dressingIssues(world,room),[
    "VENUE_BLOCKED_DOOR bay entry / entry_boards",
    "VENUE_BLOCKED_DOOR bay rear / rear_boards",
  ]);
});

test("only unloaded tables can topple, including after camera-dependent desk detail is installed", () => {
  const world = makeWorld();
  installComponent(world,compileComponent({id:"table",room:"bay",at:[1.8,0,3],kind:"table",turn:1},world,7).component);
  const table = world.components[0];
  const condition = () => previewVenue(world,{state:"overrun"}).components[0].condition;
  assert.equal(condition(),"toppled");
  world.prefabs.push({id:"cup",type:"kit_item",pos:[0,table.size[1]+.004,3.5]});
  assert.equal(condition(),"new");
  world.prefabs.pop();
  world.prefabs.push({id:"papers",type:"dressing",parts:[{k:"decal",p:[0,table.size[1]+.012,3.5]}]});
  assert.equal(condition(),"new");
});
