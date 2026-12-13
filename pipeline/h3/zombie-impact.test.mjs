import test from "node:test";
import assert from "node:assert/strict";
import { zombieImpact } from "../../channel/h3/engine/zombie-impact.js";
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
