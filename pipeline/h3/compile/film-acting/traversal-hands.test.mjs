import assert from "node:assert/strict";
import test from "node:test";
import { installRigAssets } from "../../headless-rig.mjs";
import { createFigure3 } from "../../../../channel/h3/engine/rig3.js";
import { dimsForRig, dimsFromFig } from "../../../../channel/h3/engine/motion-ik.js";
import { compileTrack, evalTrack, applyTrackResult } from "../../../../channel/h3/engine/motion-track.js";
import { traversalHands } from "../../../../channel/h3/engine/traversal-hands.js";
import { Quaternion, Vector3 } from "../../../../channel/h3/vendor/three.module.js";
import "../../../../channel/h3/engine/clips/index.js";

// Minimal Wave 5b lanes. The generated episodes directory is gitignored.
const scale=dimsForRig("d",{height:1}).scale, gap=.3*scale, roof=.6*scale+3.23;
const world={prefabs:[
  {id:"lad_up",type:"ladder",at:[0,0,.6*scale],base:0,top:9*gap,gap},
  {id:"lad_down",type:"ladder",at:[0,0,roof],base:0,top:9*gap,gap,rotY:Math.PI},
  {id:"rope_up",type:"rope",at:[3.6,0,.5*scale],base:0,top:4},
  {id:"rope_dn",type:"rope",at:[5,0,.5*scale],base:0,top:3.4},
]};
const lane=(x,segs,y=0)=>({motion:{start:{pos:[x,0],yaw:0,y},segs}});
const idle={t0:0,clip:"idle_alert"};
const scene={duration:18,actors:{
  ld:lane(0,[idle,{t0:.6,clip:"ladder_on",ladder:"lad_up",fade:.25},
    {t0:1.9,clip:"climb_ladder",fade:.12},{t0:4.9,clip:"ladder_off",fade:.12},
    {t0:7.5,clip:"walk",to:[0,roof-.5*scale],arrive:8.95,fade:.3},
    {t0:8.95,clip:"idle_alert",yaw:Math.PI,fade:.7},
    {t0:9.8,clip:"ladder_down_on",ladder:"lad_down",yaw:Math.PI,fade:.25},
    {t0:12.3,clip:"climb_ladder_down",fade:.12},{t0:15.5,clip:"ladder_down_off",fade:.12}]),
  rp:lane(3.6,[idle,{t0:.5,clip:"rope_on",rope:"rope_up",fade:.25},
    {t0:1.65,clip:"climb_rope",fade:.12},{t0:4.55,clip:"rope_off",toY:2.4,fade:.12}]),
  rp2:lane(5,[{t0:0,clip:"climb_rope_down",rope:"rope_dn"},{t0:4.2,clip:"rope_down_off",fade:.12}],1.68*scale),
  mn:lane(8.2,[idle,{t0:.8,clip:"mantle",toY:1.25*scale,fade:.2}]),
  wc:lane(11.8,[idle,{t0:.8,clip:"wall_climb",toY:1.95*scale,fade:.2}]),
  vl:lane(15.4,[idle,{t0:.3,clip:"jog",to:[15.4,2],arrive:1.48,through:true,fade:.3},
    {t0:1.48,clip:"vault_left",fade:.14}]),
}};
const prefab=id=>world.prefabs.find(p=>p.id===id);
let restore;
test.before(async()=>{restore=await installRigAssets(["fist","hand","claw"]);});
test.after(()=>restore?.());

function fixture(id,{busy,motion,groupedHands=true}={}) {
  const fig=createFigure3({},{cinematic:true,groupedHands});
  const spec=motion??scene.actors[id].motion;
  const track=compileTrack(spec,{world,dims:dimsFromFig(fig),duration:scene.duration});
  const apply=traversalHands(scene,new Map([[id,fig]]),new Map([[id,track]]),busy);
  return t=>{
    const result=evalTrack(track,t);
    applyTrackResult(fig,result);
    fig.setHands(result.hands);
    fig.root.updateMatrixWorld(true);
    const original={L:fig.handL.matrixWorld.clone(),R:fig.handR.matrixWorld.clone()};
    apply(t);
    return {fig,original};
  };
}

// Inspect the morphed mesh, independent of the terrain solver's target.
function gaps(fig,side,distance) {
  const shape=fig.handShape(side,fig.getHands()[side]);
  return ["pad","thumb"].map(name=>{
    const mesh=shape.getObjectByName(name),v=new Vector3();
    let min=Infinity;
    for(let i=0;i<mesh.geometry.attributes.position.count;i++) {
      mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld);
      min=Math.min(min,distance(v));
    }
    return min;
  });
}

test("the pad and thumb wrap a visible rung, inside the two uprights, up and down",()=>{
  const sample=fixture("ld");
  for(const [time,side,id,level] of [[1.7,"R","lad_up",5],[2.8,"L","lad_up",6],[3.85,"R","lad_up",7],
    [4.4,"L","lad_up",8],[12.5,"L","lad_down",8],[14.8,"R","lad_down",5]]) {
    const {fig}=sample(time);
    const {at,gap,base,width=.48}=prefab(id);
    const y=base+(level-.15)*gap;
    const clearance=gaps(fig,side,p=>width/2-.018-Math.abs(p.x-at[0]));
    for(const d of clearance) assert.ok(d>0,"hand inside rail at "+time);
    for(const d of gaps(fig,side,p=>Math.hypot(p.y-y,p.z-at[2])-.016))
      assert.ok(Math.abs(d)<.001,"rung clearance "+d+" at "+time);
  }
  const shape=t=>sample(t).fig.handShape("L","grip").getObjectByName("pad").morphTargetInfluences[0];
  assert.ok(shape(2.34)>.7 && shape(2.8)<.1);
});

test("grips on a rope straddle the knot and release smoothly without reversing the wrist",()=>{
  const sample=fixture("rp");
  const rope=prefab("rope_up");
  const {fig}=sample(2.45);
  for(const side of ["L","R"]) {
    for(const d of gaps(fig,side,p=>Math.hypot(p.x-rope.at[0],p.z-rope.at[2])-.022))
      assert.ok(Math.abs(d)<.002);
    const sign=side==="L"?1:-1;
    assert.ok(gaps(fig,side,p=>sign*(p.y-1.65)).every(d=>d>.025));
  }
  for(const id of ["rp","rp2","ld"]) {
    const get=fixture(id),last={};
    for(let i=0;i<=300;i++) {
      const {fig}=get(i/60);
      for(const side of ["L","R"]) {
        const q=fig["hand"+side].getWorldQuaternion(new Quaternion());
        if(i) assert.ok(q.angleTo(last[side])<.85,id+" "+side+" at "+i/60);
        last[side]=q;
      }
    }
  }
});

test("mantle, vault, high wall and landing put a flat hand on the support plane",()=>{
  for(const [id,time,top] of [["mn",1.35,1.25*scale],["vl",1.83,.9*scale],
    ["wc",1.77,1.95*scale],["ld",6.35,prefab("lad_up").top]]) {
    const {fig}=fixture(id)(time);
    for(const side of ["L","R"]) {
      assert.equal(fig.getHands()[side],"flat");
      const d=Math.min(...gaps(fig,side,p=>p.y-top));
      assert.ok(Math.abs(d)<.003,id+" "+side+" clearance "+d);
    }
  }
});

test("balance turns spread palms down without displacing wrists",()=>{
  const {fig,original}=fixture("a",{motion:{start:{pos:[0,0],yaw:.7},segs:[{clip:"balance_walk",t0:0}]}})(.81);
  for(const side of ["L","R"]) {
    const joint=fig["hand"+side];
    const back=new Vector3(side==="L"?1:-1,0,0).applyQuaternion(joint.getWorldQuaternion(new Quaternion()));
    assert.ok(back.y>.99);
    assert.ok(new Vector3().setFromMatrixPosition(original[side]).distanceTo(joint.getWorldPosition(new Vector3()))<1e-6);
  }
});

test("skip reserved, authored and classic hands and reproduce both hands after reverse seek",()=>{
  for(const opts of [
    {busy:(_,side)=>side==="L"},
    {motion:{...scene.actors.ld.motion,reach:[{limb:"handL",t0:1,t1:2,target:[.3,1,.39]}]}},
    {groupedHands:false}
  ]) {
    const {fig,original}=fixture("ld",opts)(1.7);
    assert.deepEqual(fig.handL.matrixWorld,original.L);
    if(opts.groupedHands===false) assert.deepEqual(fig.handR.matrixWorld,original.R);
    else assert.notDeepEqual(fig.handR.matrixWorld,original.R);
  }
  const sample=fixture("ld");
  const pose=t=>{
    const {fig}=sample(t);
    return [fig.handL.matrixWorld.toArray(),fig.handR.matrixWorld.toArray(),fig.getHands()];
  };
  const held=pose(2.8);
  pose(5.3);
  pose(1.22);
  assert.deepEqual(pose(2.8),held);
});
