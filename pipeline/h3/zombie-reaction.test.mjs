import test from "node:test";
import assert from "node:assert/strict";
import "../../channel/h3/engine/clips/index.js";
import { dimsForRig } from "../../channel/h3/engine/motion-ik.js";
import { compileTrack, evalTrack, worldJoints } from "../../channel/h3/engine/motion-track.js";
import { compileCrowds, CS_CHASE, CS_IDLE } from "../../channel/h3/engine/crowd-sim.js";
import { crowdPose } from "../../channel/h3/engine/crowd.js";
import { footAudit, shoeProbe } from "./foot-audit.mjs";

const dims = dimsForRig("d");
function actor(angle, spec = {}, zombie = true) {
  const to = [4*Math.sin(angle), 4*Math.cos(angle)];
  return compileTrack({ start: { pos: [0,0], yaw: 0 }, segs: [
    { t0: 0, clip: "z_idle" }, { t0: 1.8, clip: "z_chase", to, arrive: 4 },
  ], ...spec }, { duration: 4, zombie, dims });
}

function group(target, options = {}, shots = []) {
  const crowd = { id: "street", members: [{ pos: [0,0], yaw: 0 }], target, t0: .5, ...options };
  const sim = compileCrowds({ sceneSpec: { duration: 4, crowds: [crowd], shots },
    world: {}, actorPosFn: () => ({ x: 10, z: 0 }) });
  return t => {
    const ev = sim.evalMember(0, t);
    return { ...ev, pose: crowdPose(ev, sim.members[0], t, true) };
  };
}

test("Film group raises its head before the shoulders, pivots, then accelerates", () => {
  for (const x of [-8,8]) {
    const read = group([x,0]), first = read(.6), brace = read(.74), turn = read(.95);
    assert.equal(read(.4).attention, null);
    assert.ok(first.attention.yaw * Math.sign(x) > .35);
    assert.equal(Math.abs(first.attention.chest), 0);
    assert.ok(first.pose.headRot[0] < read(.4).pose.headRot[0] - .1);
    assert.ok(brace.attention.chest * Math.sign(x) > .2);
    assert.ok(Math.abs(brace.yaw) < .08);
    assert.ok(turn.yaw * Math.sign(x) > .25);
    assert.equal(turn.state, CS_IDLE);
    assert.ok(Math.abs(turn.x) < .01);
    assert.ok(Math.max(turn.pose.kneeL,turn.pose.kneeR) > .45);
    assert.ok(read(1.5).attention.launch > .1);
    assert.equal(read(3).state, CS_CHASE);
    assert.ok(read(3).x * Math.sign(x) > 1);
    assert.deepEqual(read(.95), turn);
  }
});

test("rear cue never flips the neck or lifts both shoes together", () => {
  const read = group([0,-8]);
  let swings = 0, last = null;
  for (let i=31; i<101; i++) {
    const {attention, pose} = read(i/60);
    assert.ok(attention.yaw >= -.01 && Math.abs(pose.headRot[1]) < .9);
    const feet = attention.feet;
    if (!feet) continue;
    assert.ok(feet.L.lift * feet.R.lift === 0);
    const side = feet.L.lift > .01 ? "L" : feet.R.lift > .01 ? "R" : null;
    if (side && side !== last) { swings++; last = side; }
  }
  assert.equal(swings,4);
  assert.ok(read(3).z < -1);
});

test("a side sound checks a moving stride and redirects the chase", () => {
  const read = group([0,35], { t0: 0 }, [{ t: 1.5, actor: "source" }]);
  const quiet = group([0,35], { t0: 0 });
  assert.ok(read(1.75).attention.yaw > .5);
  assert.ok(read(2.2).z - read(1.9).z < .02);
  assert.ok(read(3.9).z < quiet(3.9).z);
  assert.ok(read(3.9).x > 1);
  assert.equal(quiet(3.9).attention, null);
});

test("instant chase, scheduled movement and living extras retain their own timing", () => {
  const instant = group([8,0], { stir: false });
  assert.equal(instant(.7).attention, null);
  assert.ok(instant(.8).x > .05);
  for (const options of [{speed:1.6}, {targets:[{t:0,to:[8,0]}]}]) {
    const fixed = group([8,0], options);
    assert.ok(fixed(.8).x > 0);
    assert.equal(fixed(.8).attention?.feet, undefined);
  }
  assert.equal(group([8,0], {kind:"living"})(.8).attention, null);
});

test("named departures preserve the travel clock, stance, clearance and rewind at 60 fps", async () => {
  const probe = await shoeProbe();
  for (const angle of [0, Math.PI/2, -Math.PI/2, Math.PI, -3.13]) {
    const track = actor(angle), baseline = actor(angle, {stir:false});
    const audit = footAudit(track, probe);
    const alert = evalTrack(track,1.5);
    assert.equal(alert.expr,"dead_alert");
    assert.equal(evalTrack(track,1.91).expr,"dead_chase");
    let steps = 0;
    for (let i=25; i<=140; i++) {
      const t = i/60, v = evalTrack(track,t), joints = worldJoints(track,v);
      audit.sample(t,v,joints);
      assert.ok(joints.anLP.distanceTo(joints.anRP) > .15);
      if (t >= 1.8) continue;
      assert.ok(!v.feet.L.stepping || !v.feet.R.stepping);
      if (v.feet.L.stepping || v.feet.R.stepping) steps++;
      assert.ok(Math.hypot(v.root.x,v.root.z) < .001);
    }
    if (angle) assert.ok(steps > 5);
    assert.deepEqual(audit.result.flags, [], JSON.stringify(audit.result.peaks));
    assert.deepEqual(evalTrack(track,4).root, evalTrack(baseline,4).root);
    assert.deepEqual(evalTrack(track,1.5),alert);
  }
});

test("authored looks, short rests, disabled reactions and ongoing pursuits keep the original pose", () => {
  const angle = 1.2;
  for (const spec of [
    {look:[{t0:.9,t1:2,target:[-4,1,0]}]},
    {segs:[{t0:0,clip:"z_idle"},{t0:.16,clip:"z_chase",to:[4,0]}]},
    {segs:[{t0:0,clip:"z_chase",to:[0,2]},{t0:1.8,clip:"z_chase",to:[4,2]}]},
    {segs:[{t0:0,clip:"z_idle"},{t0:1.8,clip:"z_chase",to:[4,0],stir:false}]},
  ]) {
    const original = actor(angle,{...spec,stir:false});
    assert.deepEqual(evalTrack(actor(angle,spec),1.5),evalTrack(original,1.5));
  }
  assert.deepEqual(evalTrack(actor(angle,{},false),1.5),evalTrack(actor(angle,{stir:false},false),1.5));
});
