import assert from "node:assert/strict";
import test from "node:test";
import { DirectionalLight, PerspectiveCamera, PointLight } from "../../channel/h3/vendor/three.module.js";
import { createCrowdLod } from "../../channel/h3/engine/crowd-lod.js";

test("pan and rewind preserve edge members, off-screen casters and reflected figures", () => {
  const camera = new PerspectiveCamera(60,1,.1,100);
  const evs = [0,7,14,-14].map(x => ({x,y:0,z:-10,visible:true}));
  const members = evs.map(() => ({height:1}));
  const lod = createCrowdLod({count:4,members,specs:[{}]},0,0);
  const read = views => {
    lod.select(evs,camera.position,camera,1080,views);
    return [...lod.tiers];
  };
  assert.deepEqual(read(),[1,1,4,4]);
  camera.position.x = 14;
  assert.deepEqual(read(),[4,1,1,4]);
  camera.position.x = 0;
  assert.deepEqual(read(),[1,1,4,4]);
  assert.deepEqual(read({secondaryView:true}),[1,1,1,1]);
  const light = new DirectionalLight();
  light.castShadow = true;
  light.position.set(10,1,0);
  assert.deepEqual(read({lights:[light]}),[1,1,1,4]);
  light.position.x = -10;
  assert.deepEqual(read({lights:[light]}),[1,1,4,1]);
  const point = new PointLight();
  point.castShadow = true;
  assert.deepEqual(read({lights:[point]}),[1,1,1,1]);
  assert.deepEqual(read(),[1,1,4,4]);
});
