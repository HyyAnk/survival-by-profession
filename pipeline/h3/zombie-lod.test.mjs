import test from "node:test";
import assert from "node:assert/strict";
import { PerspectiveCamera, OrthographicCamera } from "../../channel/h3/vendor/three.module.js";
import { createCrowdLod, projectedHeight } from "../../channel/h3/engine/crowd-lod.js";

test("pixel tiers track lens, viewport, scale and depth, independent of previous frame", () => {
  const camera = new PerspectiveCamera(60, 1, .1, 100);
  const members = [1,1,1,1,1,1].map(height => ({height}));
  members[4].actorLook = {};
  const lod = createCrowdLod({members,count:6,specs:[{}]},1,0);
  const evs = [3,4,12,22,50,50].map(d => ({x:0,visible:true,z:-d}));
  const read = () => { lod.select(evs,camera.position,camera,1080); return [...lod.tiers]; };
  assert.deepEqual(read(),[0,1,1,2,0,3]);
  camera.zoom = 3;
  camera.updateProjectionMatrix();
  assert.deepEqual(read(),[0,1,1,1,0,1]);
  camera.zoom = 1;
  camera.updateProjectionMatrix();
  assert.deepEqual(read(),[0,1,1,2,0,3]);
  const h = projectedHeight(camera,540,evs[2],1);
  assert.equal(projectedHeight(camera,1080,evs[2],.5),h);
  const ortho = new OrthographicCamera(-5,5,5,-5);
  assert.equal(projectedHeight(ortho,1080,evs[0],1),projectedHeight(ortho,1080,evs[5],1));
  members[2].crowdSpec={midDist:0};
  members[3].crowdSpec={screenLod:false};
  evs[4].visible=false;
  assert.deepEqual(read(),[0,1,2,1,4,3]);
});
