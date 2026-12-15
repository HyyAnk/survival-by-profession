import assert from "node:assert/strict";
import test from "node:test";
import { installRigAssets } from "../../headless-rig.mjs";
import { createFigure3 } from "../../../../channel/h3/engine/rig3.js";
import { dimsFromFig } from "../../../../channel/h3/engine/motion-ik.js";
import { compileSceneTracks, evalTrack, applyTrackResult } from "../../../../channel/h3/engine/motion-track.js";
import { partnerHands } from "../../../../channel/h3/engine/partner-hands.js";
import { Vector3 } from "../../../../channel/h3/vendor/three.module.js";
import "../../../../channel/h3/engine/clips/index.js";

let restore;
test.before(async()=>{restore=await installRigAssets(["hand","fist","claw","tee","coat","trousers"]);});
test.after(()=>restore?.());
const world=node=>node.getWorldPosition(new Vector3());
const bend=({quaternion:q})=>2*Math.acos(Math.min(1,Math.hypot(q.w,q.y)))*180/Math.PI;

// The paired stage from motion-wave4-pairs.mjs, independent of generated episodes.
function pair(hug=false) {
  const cast=new Map(hug ? [["a",{height:.99,vest:"#1e242a",shirt:"#324c64"}],["b",{height:.96,hoodie:"#7a6a52"}]]
    : [["a",{height:.98,shirt:"#c7d3d8"}],["b",{height:1.02,coat:"#4a4038"}]]);
  const figures=new Map([...cast].map(([id,cfg])=>[id,createFigure3(cfg,{cinematic:true,groupedHands:true})]));
  const actor=(x,dir,clip)=>({motion:{start:{pos:[x,0],yaw:dir*Math.PI/2},
    segs:hug?[{t0:0,clip:"embrace"}]:[{t0:0,clip:dir===1?"idle_alert":"sit_floor"},{t0:1,clip,fade:.25},
      {t0:3.3,clip:"idle_alert",fade:.3}]}});
  const actors={a:actor(0,1,"help_up"),b:actor(hug?.34:.68,-1,"helped_up")};
  const contacts=hug ? ["a","b"].flatMap(by=>["L","R"].map(side=>({
    kind:"hold",by,on:by==="a"?"b":"a",limb:"hand"+side,t0:.1,t1:5,fade:.6,hand:"open",
    point:side==="L"?"chest":"pelvis",offset:side==="L"?[-.17,.08,-.1]:[.17,.1,-.08],surface:.03,lean:0,
  }))) : [{kind:"hold",by:"b",on:"a",limb:"handR",point:"handR",t0:1.276,t1:2.978,
    hand:"grip",surface:.07,fade:.16,fadeOut:.12,lean:.3}];
  const scene={actors,contacts,duration:5};
  const tracks=compileSceneTracks(scene,[...cast],id=>dimsFromFig(figures.get(id)));
  const compose=(busy,spec=scene)=>partnerHands(spec,figures,tracks,busy,cast);
  const apply=compose();
  const a=figures.get("a"),b=figures.get("b");
  function sample(t,pass=apply) {
    for(const [id,f] of figures) {
      const r=evalTrack(tracks.get(id),t);
      applyTrackResult(f,r);
      f.setHands(r.hands);
      f.root.updateMatrixWorld(true);
    }
    const before=[a.handR,b.handR,a.handL,b.handL].map(h=>h.matrixWorld.clone());
    pass(t);
    return before;
  }
  return {a,b,sample,compose,contacts};
}

// Approximate signed separation by binning the two actual, morphed meshes
// into 2 mm columns. A negative value is a sample inside the opposite hand.
function gap(a,b) {
  const axis=world(b.shoulderR).sub(world(a.shoulderR));
  axis.y*=.62;
  axis.normalize();
  const normal=new Vector3(0,1,0).cross(axis).normalize();
  const vertical=axis.clone().cross(normal);
  const center=world(a.handR).lerp(world(b.handR),.5);
  const map=new Map();
  let low=Infinity;
  for(const f of [a,b]) for(const mesh of f.handShape("R","cup").children) {
    const v=new Vector3();
    for(let i=0;i<mesh.geometry.attributes.position.count;i++) {
      mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld).sub(center);
      const k=Math.round(v.dot(axis)/.002)*1000+Math.round(v.dot(vertical)/.002);
      const d=v.dot(normal),range=map.get(k);
      if(f===a) map.set(k,[Math.min(range?.[0]??Infinity,d),Math.max(range?.[1]??-Infinity,d)]);
      else if(range) low=Math.min(low,Math.max(range[0]-d,d-range[1]));
    }
  }
  return low;
}

test("help up brings both shaped hands together through the pull and opens on release",()=>{
  const {a,b,sample}=pair();
  for(const t of [1.3,1.35,1.4,1.44,1.8,2.05,2.4,2.85,2.88,2.91,2.94,2.97]) {
    const before=sample(t);
    assert.deepEqual(a.handL.matrixWorld,before[2]);
    assert.deepEqual(b.handL.matrixWorld,before[3]);
    for(const f of [a,b]) {
      assert.equal(f.getHands().R,"cup");
      assert.ok(bend(f.handR)<60);
    }
    const d=gap(a,b);
    assert.ok(d>-.002,`overlap ${d} at ${t}`);
    if(t>=1.44 && t<=2.85) assert.ok(d<.002,`gap ${d} at ${t}`);
    else assert.ok(d>.005,`premature or late contact at ${t}`);
  }
  sample(2.05);
  const stamp=b.handR.matrixWorld.clone();
  sample(3.15);
  assert.equal(b.getHands().R,"open");
  sample(2.05);
  assert.deepEqual(b.handR.matrixWorld,stamp);
});

test("an occupied hand, an explicit pose or unpaired clips preserve both unmodified wrists",()=>{
  const {a,b,sample,compose,contacts}=pair();
  for(const pass of [compose((id,side)=>id==="a" && side==="R"),compose((id,side)=>id==="b" && side==="R"),
    compose(undefined,{contacts:[]}),compose(undefined,{contacts:[{...contacts[0],keepHand:true}]})]) {
    const before=sample(1.8,pass);
    assert.deepEqual(a.handR.matrixWorld,before[0]);
    assert.deepEqual(b.handR.matrixWorld,before[1]);
  }
});

test("embrace lays the palms along the back and preserves independent hand ownership",()=>{
  const {a,b,sample,compose}=pair(true);
  sample(1.5);
  for(const [f,g] of [[a,b],[b,a]]) {
    assert.deepEqual(f.getHands(),{L:"cup",R:"cup"});
    for(const side of ["L","R"]) {
      const bone=side==="L"?g.upperChest:g.pelvis;
      const h=f["hand"+side],w=bone.worldToLocal(world(h));
      const tip=bone.worldToLocal(h.localToWorld(new Vector3(0,-.13,0)));
      assert.ok(Math.abs(tip.x)<Math.abs(w.x)-.08);
      assert.ok(w.z<-.09 && tip.z<-.09);
      assert.ok(bend(h)<75);
    }
  }
  const before=sample(1.5,compose((id,side)=>id==="a" && side==="L"));
  assert.deepEqual(a.handL.matrixWorld,before[2]);
  assert.equal(a.getHands().R,"cup");
});

function walkPair(clasp,side="L",coat=true) {
  const other=side==="L"?"R":"L", sign=side==="L"?1:-1;
  const rest=clasp==="shoulder", x=(rest?.32:.3)*sign;
  const actor=at=>({motion:{start:{pos:[at,0],yaw:0},segs:[{t0:0,clip:"walk",to:[at,3.8],arrive:3.8}]}});
  const hold={kind:"hold",t0:.6,t1:3.2,fade:.45,fadeOut:.45,by:"a",on:"b",lean:0,surface:.07,
    limb:"hand"+side,point:(rest?"shoulder":"hand")+other,hand:rest?"open":"grip",clasp};
  const scene={duration:3.8,actors:{a:actor(-x),b:actor(x)},contacts:[hold]};
  const cast=new Map([["a",{height:.98,shirt:"#b85839"}],["b",{height:1.02,[coat?"coat":"shirt"]:"#296467"}]]);
  const figures=new Map([...cast].map(([id,cfg])=>[id,createFigure3(cfg,{cinematic:true,groupedHands:true})]));
  const tracks=compileSceneTracks(scene,[...cast],id=>dimsFromFig(figures.get(id)));
  let blocked;
  const pass=partnerHands(scene,figures,tracks,(id,s)=>id===blocked && s===(id==="a"?side:other),cast);
  const a=figures.get("a"),b=figures.get("b"),ha=a["hand"+side],hb=b["hand"+other];
  return {a,b,ha,hb,other,sample(t,busy) {
    blocked=busy;
    for(const [id,f] of figures) {
      const r=evalTrack(tracks.get(id),t);
      applyTrackResult(f,r);
      f.setHands(r.hands);
      f.root.updateMatrixWorld(true);
    }
    const nodes=[ha,hb,a["hand"+other],b["hand"+side]];
    const before=nodes.map(n=>n.matrixWorld.clone());
    pass(t);
    for(const [i,n] of nodes.entries())
      if(i>=2 || busy || t<.6 || t>=3.2 || rest && i===1) assert.deepEqual(n.matrixWorld,before[i]);
  }};
}

// Compare the actual skinned clothing and the visible pad in 5 mm columns.
function sleeveGap(a,b,side) {
  const mat=a["hand"+side].matrixWorld.clone().invert(), sign=side==="L"?1:-1;
  const columns=new Map(), p=new Vector3(),key=()=>Math.round(p.y/.005)*1000+Math.round(p.z/.005);
  for(const m of a.handShape(side,"cup").children) for(let i=0;i<m.geometry.attributes.position.count;i++) {
    m.getVertexPosition(i,p).applyMatrix4(m.matrixWorld).applyMatrix4(mat);
    columns.set(key(),Math.min(columns.get(key())??Infinity,sign*p.x));
  }
  let gap=Infinity;
  b.root.traverseVisible(m=>{
    if(!m.isSkinnedMesh) return;
    for(let i=0;i<m.geometry.attributes.position.count;i++) {
      m.getVertexPosition(i,p).applyMatrix4(m.matrixWorld).applyMatrix4(mat);
      const d=columns.get(key());
      if(d!==undefined) gap=Math.min(gap,d-sign*p.x);
    }
  });
  return gap;
}

for(const clasp of ["wrist","shoulder","interlace"]) for(const side of ["L","R"]) {
  test(clasp+" "+side+" follows the moving partner and releases on a seek or occupied hand",()=>{
    const {a,b,ha,hb,sample}=walkPair(clasp,side,side==="L");
    for(let i=0;i<64;i++) {
      const t=.58+i/24;
      sample(t);
      assert.ok(bend(ha)<75 && bend(hb)<75,"bend at "+t+" "+bend(ha)+" "+bend(hb));
      if(i%8===0 && t>1.05 && t<2.75 && clasp!=="interlace") {
        const gap=sleeveGap(a,b,side);
        assert.ok(Math.abs(gap)<.005,"gap at "+t+" = "+gap);
      }
    }
    sample(1.72);
    const stamp=ha.matrixWorld.clone();
    for(const busy of ["a","b"]) sample(1.72,busy);
    sample(3.4);
    assert.equal(a.handShape(side,"cup").getObjectByName("pad").visible,true);
    sample(1.72);
    assert.deepEqual(ha.matrixWorld,stamp);
  });
}

test("eight separate moving fingers cross the centre in alternating lanes",()=>{
  const {a,b,sample}=walkPair("interlace");
  sample(1.72);
  const lanes=[];
  for(const [f,s] of [[a,"L"],[b,"R"]]) {
    const cup=f.handShape(s,"cup"),group=cup.getObjectByName("interlace");
    assert.ok(cup.visible && group.visible && !cup.getObjectByName("pad").visible);
    for(const name of ["index","middle","ring","little"]) {
      const m=group.getObjectByName(name), p=new Vector3();
      let closest=Infinity,depth=0,crossed=false;
      for(let i=0;i<m.geometry.attributes.position.count;i++) {
        m.getVertexPosition(i,p).applyMatrix4(m.matrixWorld);
        const x=p.x-(world(a.handL).x+world(b.handR).x)*.5;
        if((s==="L"?x:-x)>.015) crossed=true;
        if(Math.abs(x)<closest) {closest=Math.abs(x);depth=p.z;}
      }
      assert.ok(crossed);
      lanes.push({s,depth});
    }
  }
  lanes.sort((a,b)=>a.depth-b.depth);
  assert.match(lanes.map(l=>l.s).join(""),/^(LR){4}$|^(RL){4}$/);
  sample(3.4);
  assert.ok(!a.handShape("L","cup").getObjectByName("interlace").visible);
});
