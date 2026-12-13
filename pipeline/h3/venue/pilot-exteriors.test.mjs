import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "../../../channel/h3/vendor/three.module.js";
import { createPaint, createTufts } from "../../../channel/h3/engine/city-paint.js";
import { buildWorldPrefabs } from "../../../channel/h3/engine/prefabs.js";
import { prefabBox } from "../../../channel/h3/engine/cutaway.js";
import { buildSet } from "../compile/set.mjs";
import { fitStorey } from "./storey-geometry.mjs";

test("only ground-level paving masks tufts and street clearing stays independent", () => {
  for (const level of [0,1]) {
    const rect = [-15,18,24,29.5];
    const room = { id:"yard", kind:"yard", outdoor:true, rect };
    const world = {city:{clear:[[2,2,1]]},prefabs:[],rooms:{yard:{}}};
    fitStorey({storey:{rooms:[room],level,elevation:level*3.6,height:3.6,connections:[]}},world,new Map());
    assert.deepEqual(world.city.paving,level ? undefined : [rect]);
    assert.deepEqual(world.city.clear,[[2,2,1]]);
  }
});

test("a rotated paving mask covers the slab and leaves grass beyond its edges intact", () => {
  const root = new THREE.Group(), center = [20,30], yaw = -.686;
  const tufts = createTufts({root,paint:createPaint({}),toonGrad:null,grassHex:"#658362",radius:2,clear:[[5,5,1]],
    paving:[{center,yaw,width:11,depth:12}]});
  const masks = root.children.filter(m=>m.userData.tuftClear);
  assert.equal(masks.length,2);
  const slab = masks.find(m=>m.geometry.type==="PlaneGeometry");
  assert.ok(masks.every(m=>!m.visible));
  const renderer = {
    shadowMap:{},getRenderTarget(){},getClearColor(){},getClearAlpha(){return 1;},
    setRenderTarget(){},setClearColor(){},clear(){},
    render(scene) {
      assert.ok(masks.every(m=>m.visible));
      assert.equal(scene,root);
      const ray = new THREE.Raycaster();
      const hit = (x,z) => {
        const p = new THREE.Vector3(x,100,z).applyAxisAngle(new THREE.Vector3(0,1,0),yaw);
        p.x += center[0]; p.z += center[1];
        ray.set(p,new THREE.Vector3(0,-1,0));
        return ray.intersectObject(slab).length>0;
      };
      assert.ok(hit(5.49,5.99) && hit(-5.49,-5.99));
      assert.ok(!hit(5.51,0) && !hit(0,-6.01));
    },
  };
  const camera = new THREE.PerspectiveCamera();
  camera.position.set(20,2,30);
  tufts.update(camera,0,renderer,()=>0);
  assert.equal(tufts.stats.renders,1);
  assert.ok(masks.every(m=>!m.visible));
  tufts.dispose();
});

test("static and animated roller guides flank the aperture on both axes at the declared height", t => {
  // Canvas is only needed for the slat texture. Build the actual Three meshes and measure them.
  const canvas = {getContext:()=>({fillRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){}})};
  const original = globalThis.document;
  globalThis.document = {createElement:()=>canvas};
  t.after(()=>{ if (original) globalThis.document=original; else delete globalThis.document; });
  for (const [wall,height,axis] of [["back",2.5,"x"],["left",3.04,"z"]]) {
    const {world} = buildSet({category:"office",plan:true,
      zones:[{id:"bay",at:[0,4],size:[8,8],furnish:false,plan:true,openSide:"none"}],
      doors:[{id:"gate",kind:"roller",wall,width:3.44,height,state:"open",between:["bay","outside"]}]});
    const shutter = world.prefabs.find(p=>p.id==="gate");
    assert.equal(shutter.size[1],height);
    assert.equal(shutter.pos[1],height/2);
    const ctx = { scene:new THREE.Scene(),toonMat:()=>new THREE.MeshBasicMaterial(),
      darkMetalMat:new THREE.MeshBasicMaterial(),colliders:{setBox(){}} };
    const instance = spec => buildWorldPrefabs(ctx,[spec]).byId.get("gate");
    const fixed = instance(shutter);
    const moving = instance({...shutter,open:0,venueDoors:[{op:"open",t0:0,t1:2}]});
    const bounds = mesh => new THREE.Box3().setFromObject(mesh);
    moving.update(2);
    for (const {group} of [fixed,moving]) {
      const [leaf,left,right] = group.children.map(bounds);
      assert.ok(leaf.min.y>2 && Math.abs(leaf.max.y-height)<1e-5);
      assert.ok(left.max[axis]<=leaf.min[axis]+1e-5 && right.min[axis]>=leaf.max[axis]-1e-5);
      for (const end of ["min","max"]) assert.ok(bounds(group)[end].distanceTo(new THREE.Vector3(...prefabBox(shutter)[end]))<1e-5);
    }
    moving.update(0);
    assert.ok(Math.abs(bounds(moving.group.children[0]).min.y)<1e-5);
  }
});
