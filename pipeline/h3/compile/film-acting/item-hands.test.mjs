import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { installRigAssets } from "../../headless-rig.mjs";
import { createFigure3 } from "../../../../channel/h3/engine/rig3.js";
import { Scene, Vector3 } from "../../../../channel/h3/vendor/three.module.js";
import { FIST, makeItem, holdItem, updateHeld, createSceneItems } from "../../../../channel/h3/engine/items.js";
import { createWave7Items } from "../../../../channel/h3/engine/motion-handoff.js";

const base = new URL("../../../../channel/atlas/kit/",import.meta.url);
const itemKit = { palette:JSON.parse(readFileSync(new URL("palette.json",base))), LIB:{} };
for (const id of ["keys","phone","flashlight","bottle"])
  itemKit.LIB[id] = await import(new URL("models/"+id+".mjs",base));
let restore;
test.before(async()=>{ restore = await installRigAssets(["fist","hand","claw","claw_limp"]); });
test.after(()=>restore?.());
const make = (groupedHands=true) => createFigure3({},{cinematic:true,groupedHands});
const closure = (f,side,part="pad") =>
  1-f.handShape(side,f.getHands()[side]).getObjectByName(part).morphTargetInfluences[0];

// Signed clearances to the kit's local grip surfaces, in mm. Test the actual
// deformed skin, not the holder/anchor coincidence that attachment guarantees.
function clearance(id,{x,y,z}) {
  if (id==="flashlight") return Math.hypot(x,y)-16;
  if (id==="phone") return Math.max(Math.abs(z)-4.5,Math.abs(x)-36,Math.abs(y-7)-75);
  if (id==="bottle") return Math.hypot(x,z)-(y<55?35:Math.max(14,35-21*(y-55)/43));
  // Horizontal top segment of the hexagonal key ring.
  return Math.hypot(Math.max(0,Math.abs(x)-6.75),y-13.5*Math.cos(Math.PI/6),z)-1.8;
}

function gap(mesh,item) {
  const local = item.group.matrixWorld.clone().invert().multiply(mesh.matrixWorld);
  const p = new Vector3();
  let d = Infinity;
  for (let i=0;i<mesh.geometry.attributes.position.count;i++) {
    mesh.getVertexPosition(i,p).applyMatrix4(local).multiplyScalar(1000);
    d = Math.min(d,clearance(item.meta.id,p));
  }
  return d;
}

test("both rotating wrists oppose thumb and pad on real City Kit grips",()=>{
  for (const id of Object.keys(itemKit.LIB)) for (const hand of ["L","R"]) {
    const f=make(), item=makeItem(itemKit,id);
    holdItem(f,item,{hand});
    f.setHands("point");
    f["hand"+hand].rotation.set(.2,-.87,.45);
    updateHeld(f,.5);
    f.root.updateMatrixWorld(true);
    assert.equal(f.getHands()[hand==="L"?"R":"L"],"point");
    assert.equal(f.getHands()[hand],id==="keys"?"pinch":"grip");
    for (const part of ["thumb","pad"]) {
      const d=gap(f.handShape(hand,f.getHands()[hand]).getObjectByName(part),item);
      assert.ok(d>=-1.5 && d<2.5,`${id} ${hand} ${part}: ${d.toFixed(2)} mm`);
    }
  }
});

test("classic rig, authored gestures, aim and unrelated variants keep their sockets",()=>{
  for (const [f,id,params,opts] of [[make(false),"phone",{},{}],[make(),"phone",{variant:"tablet"},{}],
    [make(),"flashlight",{},{aim:true}],[make(),"bottle",{},{shape:"open"}],[make(),"phone",{},{roll:90}]]) {
    const holder=holdItem(f,makeItem(itemKit,id,{params}),opts);
    assert.deepEqual(holder.position.toArray(),FIST.R);
    if (opts.shape) assert.equal(f.getHands().R,opts.shape);
  }
});

test("scene transfer opens one hand as the other closes and seeks exactly",()=>{
  const a=make(), b=make(), figures=new Map([["a",a],["b",b]]);
  const sceneSpec={items:[{id:"keys",attach:[
    {t:0,mode:"hand",actor:"a",hand:"R"},
    {t:1,mode:"hand",actor:"b",hand:"L",blend:.4},
    {t:2,mode:"world",pos:[0,.5,0],blend:.4},
  ]}]};
  const api=createSceneItems({sceneSpec,figures,scene:new Scene(),itemKit});
  function sample(t) {
    a.setHands("open"); b.setHands("open");
    api.update(t);
    api.applyTwoHandAndHands(t,new Map(),new Map());
    const read=(f,side)=>f.getHands()[side]==="pinch"?closure(f,side):0;
    return [read(a,"R"),read(b,"L")];
  }
  assert.deepEqual(sample(.5),[1,0]);
  const overlap=sample(1.2);
  assert.ok(overlap.every(k=>k>0 && k<1));
  assert.deepEqual(sample(1.5),[0,1]);
  assert.ok(sample(2.2)[1]<1 && sample(2.2)[1]>0);
  assert.deepEqual(sample(2.5),[0,0]);
  assert.deepEqual(sample(1.2),overlap);
});

test("pickup IK targets the same bottle contact before and after the ownership marker",()=>{
  const f=make(), figures=new Map([["a",f]]);
  const source=f.shoulderR.getWorldPosition(new Vector3()).add(new Vector3(.03,-.38,.22));
  const from={world:source.toArray(),rest:false};
  const sceneSpec={items:[{id:"drink",kit:{id:"bottle"},at:from}],
    actors:{a:{motion:{items:[{act:"take",t:1,item:"drink",from,contact:true}]}}}};
  const api=createWave7Items({sceneSpec,figures,scene:new Scene(),itemKit});
  const anchor=new Vector3();
  for (const t of [.999,1,1.001]) {
    api.update(t);
    api.getAnchorWorld("drink","grip_r",anchor);
    assert.ok(anchor.distanceTo(source)<.002,`jump at ${t}: ${anchor.distanceTo(source)}`);
  }
});

test("Wave 7 uses kit identity through take, give and put with no seek history",()=>{
  const a=make(), b=make(), figures=new Map([["a",a],["b",b]]);
  const sceneSpec={items:[{id:"drink",kit:{id:"bottle"},at:{world:[0,0,0,0]}}],
    actors:{a:{motion:{items:[{act:"take",t:1,item:"drink"},{act:"give",t:2,item:"drink",to:{actor:"b",hand:"L"}}]}},
      b:{motion:{items:[{act:"put",t:3,item:"drink",hand:"L",to:{world:[1,0,0,0]}}]}}}};
  const api=createWave7Items({sceneSpec,figures,scene:new Scene(),itemKit});
  function sample(t) {
    a.setHands("open"); b.setHands("open");
    api.update(t);
    api.applyTwoHandAndHands(t,new Map(),new Map());
    const read=(f,side)=>f.getHands()[side]==="grip"?closure(f,side):0;
    return [read(a,"R"),read(b,"L")];
  }
  const held=sample(1.5)[0];
  assert.ok(held>.5 && held<.8);
  assert.ok(sample(1.06)[0]<held && sample(1.06)[0]>0);
  assert.ok(sample(1.95)[0]<held);
  assert.deepEqual(sample(2.5),[0,held]);
  assert.ok(sample(2.95)[1]<held);
  assert.deepEqual(sample(3.1),[0,0]);
  assert.deepEqual(sample(1.5),[held,0]);
});
