import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import path from "node:path";
import { custodyCoverage } from "./phase6.mjs";
import { camGate } from "../cam-gate.mjs";
import { readJson } from "../../lib/common.mjs";

test("H holds the full fall and the exchange, separates the hatch, and covers the recording", () => {
  const {shots} = custodyCoverage(80.964);
  assert.ok(shots.length >= 16 && shots.length <= 20);
  let end = 0;
  for (const s of shots) {
    assert.equal(s.t0,end);
    assert.ok(s.t1 > s.t0);
    assert.deepEqual(s.pos0,s.pos1);
    end = s.t1;
  }
  assert.equal(end,80.964);
  assert.ok(new Set(shots.map(s=>s.lens)).size>=4);
  const at = t=>shots.find(s=>s.t0<=t && t<s.t1);
  assert.equal(at(18.4),at(25.1));
  assert.equal(at(65.7),at(71.1));
  assert.deepEqual(at(70).subjects,["pruitt","you"]);
  assert.equal(at(26).intent,"geography");
  assert.equal(at(28).emphasis,"detail");
  assert.ok(at(28).t1-at(28).t0<2);
});

const takes = process.env.H3_DEMO_TAKES;
test("H changes only the camera and passes the full recording at 30 fps",
  {skip:!takes && "Set H3_DEMO_TAKES to a demo with G and H"}, async t => {
    const file = (take,key) => path.join(takes,take,key);
    const read = (take,key) => readJson(file(take,key+".json"));
    const scene = read("H","scene"), original = read("G","scene");
    assert.deepEqual(scene.camera,custodyCoverage(original.duration));
    assert.deepEqual({...scene,camera:original.camera},original);
    for (const name of ["world.json","cast.json",...fs.readdirSync(file("G","audio")).map(s=>"audio/"+s)])
      assert.ok(fs.readFileSync(file("G",name)).equals(fs.readFileSync(file("H",name))),name);
    const gate = await camGate({world:read("H","world"),cast:read("H","cast"),scene,framingHz:30});
    assert.deepEqual(gate.errors,[]);
    t.diagnostic(JSON.stringify(gate.framing));
    assert.equal(gate.framing.samples,2429);
    assert.ok(gate.framing.closeShare<=.10);
    assert.ok(gate.framing.seconds.unclassified<4);
    assert.ok(gate.report.every(s=>Object.values(s.framing.visibility).every(v=>v>.7)));
    assert.ok(!gate.warnings.some(w=>/CAM_EDGE|CAM_AXIS|SPEAKER_CUT/.test(w)));
  });
