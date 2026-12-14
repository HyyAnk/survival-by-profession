import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import * as office_tower from "../../../channel/atlas/kit/models/office_tower.mjs";
import { createCity } from "../../../channel/h3/engine/city.js";
import { districtFlight, flightSamples } from "../../../channel/h3/engine/city-flight.js";
import { PerspectiveCamera } from "../../../channel/h3/vendor/three.module.js";
import { adaptivePreview } from "../../../channel/h3/viewer/world-preview.js";

const palette = JSON.parse(fs.readFileSync(new URL("../../../channel/atlas/kit/palette.json", import.meta.url)));
const place = [{ m:"office_tower", at:[15,20], rot:0, p:{...office_tower.meta.defaults, seed:17} }];

test("weathered roofs compile their attributes and preserve blackout across levels", async () => {
  const layout = {city:"BEL",size_m:[300,300],roads:[],lots:[],mass:[],place};
  const city = createCity({layout,kit:{LIB:{office_tower},palette},signs:false,aerial:true,
    horizon:null,disaster:{day:12,blackout:true,density:{damage:0,debris:0,bodies:0,traffic:0}}});
  city.prepare();
  const camera = new PerspectiveCamera(50,16/9,0.3,5000);
  camera.position.set(30,150,90);
  camera.lookAt(15,30,20);
  await city.preload([camera]);
  const built = city.stats.built.slice();
  city.update(camera);
  assert.deepEqual(city.stats.built,built);
  assert.equal(city.glow.size,0);
  assert.ok([...city.materials.keys()].some(k => k.includes("~deck~weather")));
  assert.deepEqual(city.stats.missing,{});
  const arc = districtFlight("IRV_downtown_w21",city);
  assert.equal(flightSamples(camera,city,30,arc).length,361);
});

test("fast preview restores shadow scheduling when the renderer throws", () => {
  const renderer = {shadowMap:{autoUpdate:true},render(){throw Error("lost");}};
  const preview = adaptivePreview(renderer,new PerspectiveCamera());
  assert.throws(()=>preview.draw({},true,0),/lost/);
  assert.equal(renderer.shadowMap.autoUpdate,true);
});
