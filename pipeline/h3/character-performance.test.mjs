import assert from "node:assert/strict";
import test from "node:test";
import { HUMAN_POSES, poseValues, expressionAt, performanceFace } from "../../channel/h3/engine/face-performance.js";

test("24 distinct portraits with continuous, seekable intensity controls", () => {
  const values = HUMAN_POSES.map(name => JSON.stringify(poseValues(name)));
  assert.equal(new Set(values).size,24);
  const track = { t0:2, t1:3, fade:.4, expr:"panic", intensity:.7 };
  const previous = { expr:"grim", t1:2, intensity:.3 };
  const at = t => poseValues(track.expr,expressionAt(track,previous,t));
  assert.deepEqual(at(2),poseValues("grim",{ intensity:.3 }));
  assert.deepEqual(at(3),poseValues("panic",{ intensity:.7 }));
  assert.notDeepEqual(at(2.2),at(2));
  assert.deepEqual(poseValues("panic",{ intensity:0 }),poseValues("calm"));
  assert.equal(performanceFace("dead_closed",2,{}),null);
});

test("blinking does not change the speaking mouth or brows", () => {
  function sample(blink) {
    const eye = [], mouth = [];
    const paint = performanceFace("worried",2,{ blink });
    paint.drawEye({cx:180,cy:270,side:-1,stroke:(...a)=>eye.push(a),ell:(...a)=>eye.push(a)});
    const ctx = new Proxy({}, { get: (_,key) => (...a)=>mouth.push([key,...a]) });
    paint.drawMouth({ctx,cy:384});
    return {eye,mouth};
  }
  const a=sample(false), b=sample(true);
  assert.deepEqual(a.eye.at(-1),b.eye.at(-1));
  assert.notDeepEqual(a.eye,b.eye);
  assert.deepEqual(a.mouth,b.mouth);
});
