import assert from "node:assert/strict";
import test from "node:test";
import { Group, Matrix4, Mesh, PlaneGeometry } from "../../../../channel/h3/vendor/three.module.js";
import { installRigAssets } from "../../headless-rig.mjs";
import { createFigure3 } from "../../../../channel/h3/engine/rig3.js";
import { closeHand } from "../../../../channel/h3/engine/human-hand.js";
import { handRaster, views } from "./hand-raster.mjs";

test("visible hand projections follow closure, orientation and both sides on reverse seeks", async t => {
  const restore = await installRigAssets([]);
  t.after(restore);
  const fig = createFigure3({}, {cinematic:true, groupedHands:true});
  function draw(side, closure, view) {
    closeHand(fig,side,"cup",closure);
    fig.root.updateMatrixWorld(true);
    const hand = fig.handShape(side,"cup");
    const frame = handRaster(hand,fig["hand"+side],fig["elbow"+side],view);
    assert.equal(frame.pixels,frame.shade.filter(x=>x>0).length);
    assert.ok(frame.axis.every(Number.isFinite));
    return frame;
  }
  const left = draw("L",1,views[0]);
  assert.notDeepEqual(draw("R",1,views[0]).shade,left.shade);
  assert.notDeepEqual(draw("L",1,views[1]).shade,left.shade);
  assert.notDeepEqual(draw("L",0,views[0]).shade,left.shade);
  assert.deepEqual(draw("L",1,views[0]),left);
});

test("only the nearest visible surface contributes, independent of draw order", () => {
  const root = new Group();
  const front = new Mesh(new PlaneGeometry(.1,.1));
  const back = new Mesh(new PlaneGeometry(.1,.1));
  front.position.z = .02;
  back.rotation.y = Math.PI;
  const draw = () => {
    root.updateMatrixWorld(true);
    return handRaster(root,root,root,new Matrix4(),64).shade[32*64+32];
  };
  root.add(front,back);
  const value = draw();
  root.add(front);
  assert.equal(draw(),value);
  front.visible = false;
  assert.ok(draw()<value);
  back.visible = false;
  assert.throws(draw,/Missing or invalid visible hand/);
});
