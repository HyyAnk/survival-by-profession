import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { compileCheckStage } from "./check-stage.mjs";
import { createCutter } from "../../../channel/h3/engine/cutaway.js";
import * as THREE from "../../../channel/h3/vendor/three.module.js";
import assert from "node:assert/strict";
import test from "node:test";
import { storeyPlan, usesStoreys } from "./storeys.mjs";
import { planIssues } from "./gates.mjs";
import { planLayout } from "../compile/building-plan.mjs";
import { buildSet } from "../compile/set.mjs";

const shell = { poly:[[-32,0],[32,0],[32,50],[-32,50]], height:24, floors:4 };
const room = (id, kind, floor = 0, extra = {}) => ({ id, kind, floor, name:id, words:[id,id+" area",id+" desk",id+" station"], ...extra });
const program = shape => ({
  shape, lift:true, storeyHeight:5.2, floors:3, width:32, entrance:{room:"entry"},
  rooms:[
    room("entry","lobby"), room("staff","office",0,{row:"back"}), room("events","hall"),
    room("gallery","atrium",1,{ span:2 }), room("balcony","mezzanine",2,{w:6}),
    room("offices","office",1), room("archive","storage",2), room("yard","yard"),
    ...(shape === "double" ? [] : [room("west","office",0,{wing:1}), room("east","ward",1,{wing:shape === "U" ? 2 : 1})]),
  ],
});
const make = shape => storeyPlan(program(shape), { category:"office", shell });
const worldAt = (plan, roomId) => buildSet(planLayout(plan,{roomId})).world;

test("stacked L/T/U and double-loaded plans have connected, non-overlapping rooms on each floor", () => {
  for (const shape of ["double","L","T","U"]) {
    const plan = make(shape);
    assert.deepEqual(planIssues(plan),[]);
    assert.deepEqual(plan.floors.map(f => f.elevation),[0,5.2,10.4]);
    assert.equal(plan.verticalLinks.length,5);
    for (const kind of ["stair_core","lift_core"]) {
      const cores = plan.floors.map(f=>f.rooms.find(r=>r.kind===kind));
      assert.deepEqual(cores[2].rect, cores[0].rect);
    }
    assert.equal(plan.floors[0].rooms.find(r=>r.id==="events").rect[3],15.4);
    const gallery = plan.floors[2].rooms.find(r=>r.kind==="gallery");
    assert.deepEqual(gallery.rect,plan.floors[1].rooms.find(r=>r.kind==="atrium").rect);
    for (const f of plan.floors) for (const r of f.rooms) {
      const layout = planLayout(plan,{roomId:r.id});
      assert.deepEqual(layout.planBox, f.planBox);
      const world = buildSet(layout).world;
      assert.ok(Object.values(world.rooms).every(z=>z.level===f.level));
      assert.ok(world.prefabs.every(p=>!p.pos || p.pos.every(Number.isFinite)));
      assert.equal(new Set(world.prefabs.map(p=>p.id)).size,world.prefabs.length);
    }
  }
});
test("upper galleries, stairs, lifts, yard and mezzanine produce filmable geometry", () => {
  const plan = make("U");
  const match = planLayout(plan,{place:"archive"});
  assert.equal(match.storey.level,2);
  assert.ok(!match.zones.some(z=>z.id==="entry"));
  const top = worldAt(plan,"gallery_gallery_f2");
  assert.ok(!top.prefabs.some(p=>p.id==="floor_gallery_gallery_f2"));
  assert.ok(top.prefabs.some(p=>p.id==="gallery_gallery_f2_down" && p.from[1]===-5.2));
  assert.ok(top.prefabs.some(p=>p.id==="structure_gallery_gallery_f2" && p.colliders.length));
  const atrium = worldAt(plan,"gallery");
  assert.ok(!atrium.prefabs.some(p=>p.id==="ceil_gallery"));
  assert.ok(atrium.prefabs.some(p=>p.id==="gallery_cap"));
  assert.ok(worldAt(plan,"balcony").prefabs.some(p=>p.id==="balcony_steps"));
  assert.ok(worldAt(plan,"lift").prefabs.some(p=>p.id==="structure_lift"));
  const yard = worldAt(plan,"yard");
  assert.ok(yard.outdoor && yard.prefabs.some(p=>p.id==="yard_paving"));
  assert.ok(!yard.prefabs.some(p=>p.id==="ceil_yard"));
  assert.ok(yard.prefabs.some(p=>p.id==="structure_yard" && p.colliders.length>=5));
});
test("invalid programs fail explicitly and single-storey legacy hall stays on the old path", () => {
  assert.equal(usesStoreys({rooms:[{kind:"hall",row:"back"}]}),false);
  const p = program("U");
  assert.throws(()=>storeyPlan(p,{shell:{...shell,height:7}}),/height/);
  assert.throws(()=>storeyPlan(p,{shell:{...shell,poly:[[-32,0],[32,0],[32,12],[-32,12]]}}),/depth/);
  assert.throws(()=>storeyPlan({...p,rooms:[...p.rooms,p.rooms[0]]},{}),/Invalid room/);
  assert.throws(()=>storeyPlan({...p,shape:"double"},{}),/wing/);
  const broken = make("T");
  broken.verticalLinks = [];
  assert.ok(planIssues(broken).some(s=>s.startsWith("VENUE_UNREACHABLE")));
});

test("through three floors the atrium stays open, including cached floor detail and the scale figure", t => {
  const spec = program("T");
  Object.assign(spec.rooms.find(r => r.kind === "atrium"), { floor:0, span:3 });
  const plan = storeyPlan(spec,{category:"office", shell});
  const base = worldAt(plan,"gallery");
  assert.equal(base.prefabs.find(p=>p.id === "gallery_cap").pos[1],3*5.2-0.12);
  const top = plan.floors[2].rooms.find(r=>r.kind==="gallery");
  const dir = mkdtempSync(path.join(tmpdir(),"h3-venue-stack-"));
  t.after(()=>rmSync(dir, {recursive:true,force:true}));
  const target = {site:"test-stack",venue:{meta:{},states:{clean:{}}}};
  const {world,scene} = compileCheckStage(target,plan,top,"clean",dir);
  const [a,b,c,d] = world.storey.voids.find(v=>v.room===top.id).rect;
  const inside = (x,z) => x > a && x < c && z > b && z < d;
  assert.ok(!inside(...scene.actors.you.motion.start.pos));
  for (const p of world.prefabs.filter(p=>p.id.startsWith("dress_"))) {
    if (p.type === "kit_item" && p.pos[1] < 0.5) assert.ok(!inside(p.pos[0],p.pos[2]),p.id);
    for (const part of p.parts || []) if (part.p[1] < 0.1) assert.ok(!inside(part.p[0],part.p[2]),part.id);
  }
});

test("high-angle plan cut adds backing outside the slab and restores ordinary shots on seek", () => {
  const scene = new THREE.Scene();
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(20,20),new THREE.MeshBasicMaterial());
  mesh.rotation.x = -Math.PI/2;
  scene.add(mesh);
  const world = {outdoor:false,lighting:{preset:"interiorNight"}, rooms:{hall:{box:[[-5,0,-5],[5,3.2,5]]}},
    prefabs:[{id:"plan_slab_floor",type:"floor_plane",pos:[0,-0.02,0],size:[20,20],cut:"keep"}]};
  const shots = [7,1.6].map(y=>({pos0:[0,y,6],pos1:[0,y,6],cut:{room:"hall"}}));
  const cutter = createCutter(world, shots, [{mesh,objects:[mesh]}]);
  cutter.apply(0);
  const visible = () => scene.children.filter(m=>m.visible && m.name === "cutaway:plan_apron");
  assert.equal(visible().length,4);
  cutter.apply(1);
  assert.equal(visible().length,0);
});
