import assert from "node:assert/strict";
import test from "node:test";
import { installRigAssets } from "../../headless-rig.mjs";
import { createFigure3 } from "../../../../channel/h3/engine/rig3.js";
import { closeHand } from "../../../../channel/h3/engine/human-hand.js";
import { fingerSkin } from "../../../../channel/h3/engine/finger-pose.js";

// No preloaded hand assets. A grouped figure must own its poses even in this case.
let restore;
test.before(async()=>{restore=await installRigAssets([]);});
test.after(()=>restore?.());
const make=()=>createFigure3({}, {cinematic:true,groupedHands:true});

test("grouped signals are mirrored and have the expected silhouettes without GLB hands",()=>{
  const fig=make();
  for(const pose of ["fist","thumb","two","open","limp","two","thumb"]) {
    fig.setHands(pose);
    for(const side of ["L","R"]) {
      const shape=fig.handShape(side,pose);
      assert.equal(shape.scale.x,side==="L"?1:-1);
      assert.deepEqual(shape.parent.children.filter(n=>n.visible).map(n=>n.name),["human:"+pose]);
      for(const mesh of shape.children) {
        const g=mesh.geometry;
        assert.ok(g.attributes.position.array.every(Number.isFinite));
        assert.ok(g.attributes.normal.array.every(Number.isFinite));
        g.computeBoundingBox();
      }
      const bounds=part=>shape.getObjectByName(part).geometry.boundingBox;
      if(pose==="thumb") assert.ok(bounds("thumb").max.z-bounds("pad").max.z>.04);
      if(pose==="two") {
        assert.ok(bounds("index").min.y<-.145 && bounds("middle").min.y<-.15);
        assert.ok(bounds("index").max.z-bounds("middle").max.z>.035);
        assert.ok(bounds("pad").min.y>-.125);
      }
    }
  }
  assert.equal(fig.handShape("L","thumb").getObjectByName("pad").geometry,
    fig.handShape("R","fist").getObjectByName("pad").geometry);
});

test("one wrist's command and face changes preserve the other wrist's closure and scale",()=>{
  const fig=make();
  const hand=fig.handShape("R","pinch");
  const weight=()=>hand.getObjectByName("pad").morphTargetInfluences[0];
  closeHand(fig,"R","pinch",.25);
  closeHand(fig,"L","cup",.875);
  assert.equal(weight(),.75);
  fig.setExpr("worried");
  assert.equal(weight(),.75);
  fig.setHands({R:"pinch",L:"open"},{R:.9});
  assert.equal(weight(),0);
  fig.setHandSide("L","two");
  assert.equal(hand.scale.x,-.9);
  closeHand(fig,"R","pinch",2);
  assert.equal(hand.scale.x,-1);
  assert.equal(weight(),0);
  closeHand(fig,"R","pinch",-1);
  assert.equal(weight(),1);
  assert.throws(()=>closeHand(fig,"R","cup",NaN),/finite/);
  assert.deepEqual(fig.getHands(),{R:"pinch",L:"two"});
});

test("link creates one edge digit on demand and keeps its seek controller per wrist",()=>{
  const fig=make();
  fig.setHands("link");
  const left=fig.handShape("L","link"), right=fig.handShape("R","link");
  const little=shape=>shape.getObjectByName("little").geometry.attributes.position.array;
  const initial=little(left).slice();
  const pose=fingerSkin(left,"L");
  pose(1);
  assert.notDeepEqual(little(left),initial);
  assert.deepEqual(little(right),initial);
  fig.setHandSide("L","link");
  assert.equal(left.children.filter(m=>m.name==="little").length,1);
  assert.equal(fingerSkin(left,"L"),pose);
  pose(0);
  assert.deepEqual(little(left),initial);
});

test("a one-sided override preserves the other requested shape before fallback",()=>{
  const fig=make();
  fig.setHands("reach");
  fig.setHandSide("L","open");
  assert.deepEqual(fig.requestedHands,{L:"open",R:"reach"});
  assert.deepEqual(fig.getHands(),{L:"open",R:"fist"});
});
