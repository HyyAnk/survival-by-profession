import assert from "node:assert/strict";
import test from "node:test";
import {installRigAssets} from "../../headless-rig.mjs";
import {createFigure3} from "../../../../channel/h3/engine/rig3.js";
import {dimsFromFig} from "../../../../channel/h3/engine/motion-ik.js";
import {compileSceneTracks,evalTrack,applyTrackResult} from "../../../../channel/h3/engine/motion-track.js";
import {partnerHands} from "../../../../channel/h3/engine/partner-hands.js";
import {Vector3} from "../../../../channel/h3/vendor/three.module.js";
import "../../../../channel/h3/engine/clips/index.js";

let restore;
test.before(async()=>{restore=await installRigAssets(["hand","fist","claw","hoodie","tee","coat","trousers"]);});
test.after(()=>restore?.());
const V=(...p)=>new Vector3(...p);
const world=n=>n.getWorldPosition(V());
const bend=({quaternion:q})=>2*Math.acos(Math.min(1,Math.hypot(q.w,q.y)))*180/Math.PI;
const state=f=>[...f.pelvis.matrixWorld.elements,...f.root.matrixWorld.elements];
const actor=(x,yaw,segs,ride)=>({motion:{start:{pos:[x,0],yaw},segs,ride}});

function run(actors,cfg,contacts=[]) {
  const cast=new Map(Object.entries(cfg));
  const figures=new Map([...cast].map(([id,c])=>[id,createFigure3(c,{cinematic:true,groupedHands:true})]));
  const scene={actors,contacts,duration:6};
  const tracks=compileSceneTracks(scene,[...cast],id=>dimsFromFig(figures.get(id)));
  const compose=busy=>partnerHands(scene,figures,tracks,busy,cast);
  const pass=compose();
  const a=figures.get("a"),b=figures.get("b");
  return {a,b,compose,sample(t,apply=pass) {
    for(const [id,f] of figures) {
      const r=evalTrack(tracks.get(id),t);
      applyTrackResult(f,r);
      f.setHands(r.hands);
      f.root.updateMatrixWorld(true);
    }
    const pose=[state(a),state(b)];
    const before=[a.handL,a.handR,b.handL,b.handR].map(n=>n.matrixWorld.clone());
    apply(t);
    assert.deepEqual([state(a),state(b)],pose);
    return before;
  }};
}

// Compare vertices in wrist coordinates. Keep the palm-facing half-space,
// bin by 5 mm columns and sample the actual skinned garment and morphed pad.
function garmentGap(f,g,side) {
  const sign=side==="L"?1:-1,hand=f.handShape(side,"cup");
  const mat=f["hand"+side].matrixWorld.clone().invert();
  const depths=new Map(),v=V(),key=p=>1000*Math.round(p.y/.005)+Math.round(p.z/.005);
  for(const mesh of hand.children) for(let i=0;i<mesh.geometry.attributes.position.count;i++) {
    mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld).applyMatrix4(mat);
    const k=key(v);
    depths.set(k,Math.min(depths.get(k)??Infinity,sign*v.x));
  }
  let gap=Infinity;
  g.root.traverseVisible(m=>{
    if(!m.isSkinnedMesh) return;
    for(let i=0;i<m.geometry.attributes.position.count;i++) {
      m.getVertexPosition(i,v).applyMatrix4(m.matrixWorld).applyMatrix4(mat);
      const h=depths.get(key(v));
      if(h!=null && sign*v.x<=0) gap=Math.min(gap,h-sign*v.x);
    }
  });
  return gap;
}

function ride(back) {
  const pose=back?"piggyback":"cradle_carry";
  const walk=back?"piggyback_walk":"cradle_walk";
  const contact={t0:0,t1:8,on:"a",joint:"chest",point:"pelvis",yaw:back?0:-Math.PI/2,
    offset:back?[.08,-.34,-.31]:[.16,-.12,.3],at:[0,back?-.3:.3],fade:0,fadeOut:0};
  return run({
    a:actor(0,Math.PI/2,[{t0:0,clip:pose},{t0:1,clip:walk,to:[3,0],arrive:5.26,fade:.45},
      {t0:5.31,clip:pose,fade:.4}]),
    b:actor(back?-.25:.3,back?Math.PI/2:0,[{t0:0,clip:back?"piggyback_ride":"carried_cradle"}],[contact]),
  },{
    a:back?{height:1,hoodie:"#5a4a3c",trousers:"#1c1e23"}:{height:1.02,coat:"#4a4038",trousers:"#2b2620"},
    b:back?{height:.9,hoodie:"#7a3f3a",trousers:"#1c1e23"}:{height:.92,shirt:"#324c64",trousers:"#1f2530",vest:"#1e242a"},
  });
}

for(const back of [true,false]) test((back?"piggyback":"cradle")+" fits both people during the gait without moving the ride",()=>{
  const {a,b,sample,compose}=ride(back);
  for(const t of [.3,1.46,2,2.7,4.1,5.72]) {
    const before=sample(t);
    if(!back) {
      assert.deepEqual(b.handL.matrixWorld,before[2]);
      assert.ok(world(b.elbowR).y<world(a.shoulderL).y+.09);
    }
    for(const [f,g] of [[a,b],[b,a]]) for(const side of ["L","R"]) {
      if(!back && f===b && side==="L") continue;
      assert.equal(f.getHands()[side],"cup");
      const gap=garmentGap(f,g,side);
      assert.ok(Math.abs(gap)<.005,side+" at "+t+" gap "+gap);
      assert.ok(bend(f["hand"+side])<80);
    }
  }
  const stamp=b.handR.matrixWorld.clone();
  const before=sample(1.4,compose((id,side)=>id==="a"?side==="L":side==="R"));
  assert.deepEqual(a.handL.matrixWorld,before[0]);
  assert.deepEqual(b.handR.matrixWorld,before[3]);
  sample(5.72);
  assert.deepEqual(b.handR.matrixWorld,stamp);
});

function greeting(kind,withHold=true) {
  const facing=kind==="handshake",assist=kind==="assist";
  const half=facing ? .42 : assist ? .24 : .3;
  const step=x=>actor(x,facing ? -Math.sign(x)*Math.PI/2 : 0,
    [facing ? {t0:0,clip:"stand_relaxed"} : {t0:0,clip:"walk",to:[x,3.8],arrive:3.8}]);
  const hold={kind:"hold",t0:.6,t1:3.2,fade:.45,fadeOut:.45,by:"a",on:"b",lean:0,surface:.07,
    limb:facing?"handR":"handL",point:assist?"chest":"handR",hand:assist?"open":"grip"};
  if(assist) hold.offset=[.08,0,-.1];
  return run({a:step(-half),b:step(half)},{
    a:{height:.98,shirt:"#b85839",trousers:"#262b33"},
    b:{height:1.02,coat:"#296467",trousers:"#2b2620"},
  },withHold?[hold]:[]);
}

// Compare the deformed surfaces in 3 mm columns along the clasp normal.
// A single fingertip near the other palm is insufficient for a supported grip.
function clasp(a,b,side) {
  const up=V(0,1,0),facing=side==="R";
  const axis=facing ? world(b.shoulderR).sub(world(a.shoulderR)).multiply(V(1,.62,1)).normalize() : up;
  const normal=facing ? V().crossVectors(up,axis).normalize() : V(1,0,0).applyAxisAngle(up,.58);
  const depth=axis.clone().cross(normal),cells=new Map(),p=V();
  let gap=Infinity,near=0;
  for(const [f,s] of [[a,side],[b,"R"]]) {
    assert.equal(f.getHands()[s],"cup");
    assert.ok(bend(f["hand"+s])<45);
    for(const mesh of f.handShape(s,"cup").children) for(let i=0;i<mesh.geometry.attributes.position.count;i++) {
      mesh.getVertexPosition(i,p).applyMatrix4(mesh.matrixWorld);
      const k=1000*Math.round(p.dot(axis)/.003)+Math.round(p.dot(depth)/.003);
      const d=p.dot(normal),h=cells.get(k);
      if(f===a) cells.set(k,Math.max(h??-Infinity,d));
      else if(h!=null) {
        gap=Math.min(gap,d-h);
        if(Math.abs(d-h)<.003) near++;
      }
    }
  }
  return {gap,near};
}

for(const kind of ["handshake","stroll","assist"]) test(kind+" follows only the authored hold and leaves free hands alone",()=>{
  const {a,b,sample,compose}=greeting(kind);
  const side=kind==="handshake"?"R":"L",index=side==="R"?1:0;
  const hands=[a.handL,a.handR,b.handL,b.handR];
  const unchanged=before=>hands.forEach((n,i)=>assert.deepEqual(n.matrixWorld,before[i]));
  unchanged(sample(.34));
  for(let i=0;i<=20;i++) {
    const t=1.05+i*.085,before=sample(t);
    assert.deepEqual(hands[1-index].matrixWorld,before[1-index]);
    assert.deepEqual(b.handL.matrixWorld,before[2]);
    if(kind==="assist") {
      assert.deepEqual(b.handR.matrixWorld,before[3]);
      assert.equal(a.getHands().L,"cup");
      const gap=garmentGap(a,b,"L");
      assert.ok(Math.abs(gap)<.005,"back at "+t+" gap "+gap);
    } else {
      const {gap,near}=clasp(a,b,side);
      assert.ok(Math.abs(gap)<.003 && near>=10,kind+" at "+t+" gap "+gap+" nearby samples "+near);
    }
  }
  const stamp=hands[index].matrixWorld.clone();
  unchanged(sample(3.4));
  unchanged(sample(1.4,compose((id,s)=>id==="a" && s===side)));
  if(kind!=="assist") unchanged(sample(1.4,compose((id,s)=>id==="b" && s==="R")));
  sample(2.75);
  assert.deepEqual(hands[index].matrixWorld,stamp);
});

test("walking close alongside someone never creates an implicit hold",()=>{
  const {a,b,sample}=greeting("stroll",false);
  const before=sample(1.7);
  assert.deepEqual(a.handL.matrixWorld,before[0]);
  assert.deepEqual(b.handR.matrixWorld,before[3]);
});
