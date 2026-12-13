import test from "node:test";
import assert from "node:assert/strict";
import { prepareImpacts, zombieImpact } from "../../channel/h3/engine/zombie-impact.js";
import { restQPose } from "../../channel/h3/engine/motion.js";

const rest = restQPose();
function sample(age, region = "shoulder", contactSide = "L", seed = 1) {
  const p = restQPose();
  zombieImpact(p, { t: 1.3, region, contactSide, strength: 1.3 }, age, 0, -1, seed);
  return p;
}

test("contact side leads the other arm, then head and pelvis follow", () => {
  assert.deepEqual(sample(0), rest);
  for (const side of ["L", "R"]) {
    const pose = sample(.023, "shoulder", side);
    const other = side === "L" ? "R" : "L";
    assert.ok(rest.q["sh"+side].angleTo(pose.q["sh"+side]) > .15);
    assert.deepEqual(pose.q["sh"+other], rest.q["sh"+other]);
    assert.deepEqual(pose.q.headRot, rest.q.headRot);
    assert.deepEqual(pose.pos.pelvisPos, rest.pos.pelvisPos);
  }
  assert.notDeepEqual(sample(.08).q.headRot, rest.q.headRot);
  assert.notDeepEqual(sample(.08).pos.pelvisPos, rest.pos.pelvisPos);
  assert.notDeepEqual(sample(.02, "head").q.headRot, rest.q.headRot);
});

test("deterministic variation settles cleanly before the held fall pose", () => {
  const a = sample(.08);
  assert.notDeepEqual(a, sample(.08, "shoulder", "L", 3));
  assert.deepEqual(sample(.6), rest);
  assert.deepEqual(sample(.08), a);
});

function poseAt(times, t, clip = "z_idle") {
  const hits = times.map(time => ({ t: time, region: "shoulder", contactSide: "L" }));
  const pose = restQPose();
  const events = prepareImpacts(hits, [{ t0: 0, clip: { name: clip } }]);
  for (const h of events) zombieImpact(pose, h, t - h.t, 0, -1, 1);
  return pose;
}

test("crawl support stays planted and a moving body carries momentum", () => {
  const low = poseAt([1], 1.08, "z_crawl");
  assert.deepEqual(low.pos, rest.pos);
  assert.deepEqual(low.q.shL, rest.q.shL);
  assert.notDeepEqual(low.q.upChestRot, rest.q.upChestRot);
  assert.deepEqual(poseAt([1], 1.04, "z_chase").pos, rest.pos);
  assert.notDeepEqual(poseAt([1], 1.04).pos, rest.pos);
  assert.notDeepEqual(poseAt([1], 1.08, "z_limp"), poseAt([1], 1.08));
});

test("a second beat takes over continuously, simultaneous gestures stay bounded", () => {
  assert.deepEqual(poseAt([1, 1.08], 1.08), poseAt([1], 1.08));
  const single = poseAt([1], 1.05);
  const pair = poseAt([1, 1], 1.05);
  assert.ok(rest.q.shL.angleTo(pair.q.shL) < rest.q.shL.angleTo(single.q.shL) * 1.25);
  assert.deepEqual(poseAt([1, 1.08], 1.7), rest);
});
