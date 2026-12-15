import assert from "node:assert/strict";
import test from "node:test";
import { installRigAssets } from "../../headless-rig.mjs";
import { createFigure3 } from "../../../../channel/h3/engine/rig3.js";
import { createTurns } from "../../../../channel/h3/engine/turn.js";
import { closeHand } from "../../../../channel/h3/engine/human-hand.js";
import { fingerSkin } from "../../../../channel/h3/engine/finger-pose.js";
import { buttonPose, contactTiming, padOffset } from "../../../../channel/h3/engine/finger-contact.js";
import { Quaternion, Vector3 } from "../../../../channel/h3/vendor/three.module.js";
import { seatedHands } from "../../../../channel/h3/engine/seated-hands.js";
import { verifyHold } from "../../film-props/rehearsal/acting-evidence.mjs";
import { evaluateFrame } from "../../film-props/rehearsal/evidence.mjs";
import { directFilmActing } from "./direction.mjs";
import { actingErrors } from "./contract.mjs";

let restore;
test.before(async()=>{restore=await installRigAssets(["fist","hand","claw","claw_limp"]);});
test.after(()=>restore?.());
const make=(cfg={})=>createFigure3(cfg,{cinematic:true,groupedHands:true});

test("review hands opt in without changing default scenes, crowds or the dead",()=>{
  const s={duration:1,actors:{},compiled:{}};
  directFilmActing(s,{},[],[],{},{fingerContact:true});
  assert.equal(s.filmActing.hands,"grouped");
  s.filmActing.hands="other";
  assert.ok(actingErrors(s).length);
  const classic=createFigure3({},{}), dead=make({zombie:true,turned:true});
  assert.equal(classic.handShape("L","open").getObjectByName("pad"),undefined);
  assert.ok(dead.handShape("R","claw"));
  assert.equal(dead.handShape("R","open"),undefined);
  const f=make();
  for(const shape of ["open","cup","flat","fist","point","grip","pinch","press","rest"]) {
    f.setHands(shape);
    for(const side of ["L","R"]) {
      const node=f.handShape(side,shape);
      assert.equal(node.visible,true);
      assert.equal(node.scale.x,side==="R"?-1:1);
      assert.ok(node.getObjectByName("pad") && node.getObjectByName("thumb"));
    }
  }
});

test("unspecified buttons use the index on either wrist, explicit thumb keeps the pad on the cap",()=>{
  const f=make(), top=new Vector3(1,2,3), up=new Vector3(0,1,0);
  for(const side of ["L","R"]) for(const command of [{},{pressFinger:"index"},{pressFinger:"thumb"}]) {
    const flat=new Quaternion().setFromAxisAngle(new Vector3(0,0,1),(side==="L"?1:-1)*Math.PI/2);
    const {shape,q,wrist}=buttonPose(f,side,command,flat,up,top,0);
    const finger=command.pressFinger??"index";
    assert.equal(shape==="press",finger==="index");
    const hand=f.handShape(side,shape);
    const scale=f["hand"+side].getWorldScale(new Vector3()).x;
    const tip=padOffset(hand,finger,q,up).multiplyScalar(scale).add(wrist);
    assert.ok(tip.distanceTo(top)<1e-6);
    assert.ok(padOffset(hand,"pad",q,up).multiplyScalar(scale).add(wrist).y>top.y+.002);
  }
});

test("turn_dead hides both human hands on their own wrists and reverse seek restores them",()=>{
  const fig=make(), other=make();
  fig.setHands("cup");
  const clip={name:"turn_fast",dur:2,events:[{name:"turn_pale",u:.1},{name:"turn_dead",u:.6}]};
  const track={layers:[],segs:[{clip,t0:0,t1:2,rate:1,offset:0}]};
  const turns=createTurns({},new Map([["v",fig]]),new Map([["v",track]]));
  for(const t of [1.19,1.2,1.8,.75]) {
    turns.apply(t);
    for(const side of ["L","R"]) {
      const [living,claw]=fig["hand"+side].children;
      assert.equal(living.visible,t<1.2);
      assert.equal(claw.visible,t>=1.2);
      assert.equal(fig.handShape(side,"cup").parent,living);
      assert.equal(other["hand"+side].children[0].visible,true);
    }
  }
});

test("seated rest follows the motion window and leaves a held object or authored gesture alone",()=>{
  const f=make(), g=make({coat:"#735033"});
  const seat={clip:"sit_chair",t0:2,support:{kind:"seat",at:[0,.52,0]}};
  const motion={segs:[seat,{clip:"walk",t0:8}],upper:[{t0:5,t1:6}]};
  const scene={actors:{a:{motion},b:{motion}},filmActing:{hold:{actor:"a",other:"b",press:4}}};
  const apply=seatedHands(scene,new Map([["a",f],["b",g]]));
  for(const fig of [f,g]) {
    fig.hipL.rotation.x=fig.hipR.rotation.x=-Math.PI/2;
    fig.root.updateMatrixWorld(true);
  }
  for(const t of [.8,3,5.5,8,3]) {
    f.setHands({L:"grip",R:"open"});
    g.setHands("open");
    apply(t);
    const expected=t===3?"rest":"open";
    assert.deepEqual(f.getHands(),{L:"grip",R:expected});
    assert.deepEqual(g.getHands(),{L:expected,R:expected});
    assert.ok(f.handR.matrixWorld.elements.every(Number.isFinite));
  }
});

test("hand closure and link are per instance and restore exact geometry on rewind",()=>{
  const f=make(), g=make();
  closeHand(f,"R","pinch",.35);
  const pinch=x=>x.handShape("R","pinch").children[0].morphTargetInfluences[0];
  assert.equal(pinch(f),.65);
  assert.equal(pinch(g),0);
  f.setHands("pinch");
  assert.equal(pinch(f),0);
  const link=f.handShape("L","link"), pose=fingerSkin(link,"L");
  const points=()=>link.getObjectByName("little").geometry.attributes.position.array.slice();
  const rest=points();
  pose(1);
  assert.notDeepEqual(points(),rest);
  assert.equal(g.handShape("L","link").getObjectByName("little"),undefined);
  pose(0);
  assert.deepEqual(points(),rest);
});

test("a close pair of palm centres cannot substitute for visible finger evidence",()=>{
  const h={actor:"a",other:"b",t0:1,press:3,fingers:{lift:5,hook:6},release:6.4,t1:8};
  assert.equal(contactTiming(h,3).press,1);
  assert.equal(contactTiming(h,6).curl,1);
  assert.equal(contactTiming(h,8).curl,0);
  const actor={seat:[0,0,0],forward:[1,0,0]};
  const times=[2.7,3,3.25,5,6,6.4,7.1,7.75,.78,8.4];
  for(let i=1;i<=9;i++) times.push(6-i/24,6.4+i/24);
  const samples=times.map(time=>({time,actor,other:actor,gap:.05,image:"s52-hold-01.jpg",
    support:["a","b"].flatMap(id=>["L","R"].map(side=>({id,side,bench:id==="a" && side==="R",
      point:[0,.52,0],bend:25,gap:.0006}))),
    fingers:{finger:"index",cap:[0,0,.3],button:time<3?.02:.0004,depth:-.0004,travel:time>=3 && time<=5?.003:0,
      joint:[0,0,.5],little:time>=7?.2:0,overlap:.019,wristDegrees:[30,33]}}));
  const verify=()=>verifyHold({hold:h,cues:[]},{source:"ok",samples,reverseSeek:true},"ok",()=>true);
  assert.equal(verify().fingers.travel,.003);
  assert.equal(verify().support.count,10);
  const seat=samples[8].support[1];
  for(const change of [{gap:.005},{gap:-.009},{bend:72},{bench:false}]) {
    const original={...seat};
    Object.assign(seat,change);
    assert.throws(verify,/resting wrist/);
    Object.assign(seat,original);
  }
  for(const [i,field,value] of [[1,"finger","thumb"],[1,"button",.008],[1,"depth",-.006],[4,"overlap",0],[10,"little",-.006],[6,"little",0]]) {
    const f=samples[i].fingers, old=f[field];
    f[field]=value;
    assert.throws(verify);
    f[field]=old;
  }
  const e={kind:"pull",prop:"timer",t:2};
  const row={...e,source:"ok",time:2,inFrame:true,blocked:false,loopSpan:.16};
  assert.ok(evaluateFrame(e,row,"ok","grouped"));
  row.hands=[{bend:21},{bend:34,shape:"pinch",parts:{thumb:.001,pad:.002}}];
  row.mountError=0;
  row.mountErrors=[0,0,.05,0];
  assert.ok(evaluateFrame(e,row,"ok","grouped"));
  row.mountErrors.fill(0);
  assert.equal(evaluateFrame(e,row,"ok","grouped"),null);
  row.hands[1].parts.pad=-.012;
  assert.ok(evaluateFrame(e,row,"ok","grouped"));
});
