import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { audioTime, roomProfile, contactFilter } from "./impact-foley.mjs";
import { analyzeH3Foley } from "./fx-foley.mjs";

test("contact audio follows the rendered clock, including offsets and holds", () => {
  const scene = {duration:5,time:{hold:.2,speed:.5,offset:1}};
  assert.equal(audioTime(scene,1.4),1);
  assert.equal(audioTime(scene,.9),null);
  assert.equal(audioTime(scene,4),null);
});

test("corridors have a longer reflection than rooms, open air has none", () => {
  const world = {rooms:{a:{box:[[0,0,0],[2,3,10]]},b:{box:[[3,0,0],[8,3,5]]}}};
  assert.equal(roomProfile(world,[1,1,3],true),"corridor");
  assert.equal(roomProfile(world,[4,1,3],true),"room");
  assert.equal(roomProfile(world,[1,1,3],false),"open");
  const filter = contactFilter({seconds:.27,space:"corridor"});
  assert.match(filter,/aecho/);
  assert.doesNotMatch(contactFilter({seconds:.27,space:"open"}),/aecho/);
  const r = spawnSync("ffmpeg",["-v","error","-f","lavfi","-i","sine=d=0.5","-af",filter,"-f","null","-"]);
  assert.equal(r.status,0,r.stderr.toString());
});

test("material cues are repeatable, vary between takes, and leave unbound misses silent", async () => {
  const materials = ["cloth","cloth","skin","concrete","wood","metal","glass","dirt",undefined];
  const scene = {duration:10,actors:{},shots:materials.map((impactMaterial,i) => ({
    t:i+.3, impactMaterial,target:[0,1,0],muzzle:[0,1,3],silenced:true
  })),camera:{shots:[{t0:0,t1:10,pos0:[0,2,5],pos1:[0,2,5],look0:[0,1,0],look1:[0,1,0]}]}};
  const run = () => analyzeH3Foley({scene,epDir:process.cwd(),world:{},cast:{actors:{}}});
  const {cues} = await run();
  const hits = cues.filter(c => c.k === "hit");
  assert.deepEqual(hits.map(h => h.material),materials.slice(0,-1));
  assert.notEqual(hits[0].name,hits[1].name);
  assert.equal(cues.filter(c => c.k === "rustle").length,2);
  assert.deepEqual((await run()).cues,cues);
});
