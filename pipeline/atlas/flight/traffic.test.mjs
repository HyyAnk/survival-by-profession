import { test } from "node:test";
import assert from "node:assert/strict";
import { trafficLanes, vehiclePose } from "../../../channel/h3/engine/city-traffic.js";
const road = {id:"east",line:[[0,0],[500,0]],cls:"arterial",w:18,section:{median:2}};

test("two-way activity stays in lanes, travels with the road and seeks deterministically", () => {
  const [east,west] = trafficLanes([road]);
  assert.equal(vehiclePose(east,0,0).z,2.75);
  assert.equal(vehiclePose(west,0,0).z,-2.75);
  for (const lane of [east,west]) {
    const first = vehiclePose(lane,0,0);
    const later = vehiclePose(lane,0,1);
    assert.equal(Math.sign(later.x-first.x),lane.dir);
    assert.deepEqual(vehiclePose(lane,0,0),first);
    assert.ok(lane.length/lane.count > 30);
  }
});

test("no moving cars in blocked shots, blackouts, disaster areas, or closed roads", () => {
  for (const spec of [{blackout:true},{day:1},{day:20},{density:{traffic:0}}])
    assert.deepEqual(trafficLanes([road],spec),[]);
  assert.deepEqual(trafficLanes([{...road,closed:true}]),[]);
  assert.deepEqual(trafficLanes([road],null,[[100,0,20]]),[]);
  assert.deepEqual(trafficLanes([]),[]);
});
