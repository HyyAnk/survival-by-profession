import assert from "node:assert/strict";
import test from "node:test";
import "../../channel/h3/engine/clips/index.js";
import { compileTrack, evalTrack, worldJoints } from "../../channel/h3/engine/motion-track.js";
import { dimsForRig } from "../../channel/h3/engine/motion-ik.js";
import { footAudit, shoeProbe } from "./foot-audit.mjs";

const probe = await shoeProbe();
const track = compileTrack({ segs: [{ t0: 0, clip: "idle_alert" }] }, { duration: 2, dims: dimsForRig("d") });

function sample(audit, change) {
  for (let i = 0; i < 6; i++) {
    const t = 0.5 + i / 60;
    const res = evalTrack(track, t), joints = worldJoints(track, res);
    if (i >= 3) change(res, joints);
    audit.sample(t, res, joints);
  }
  return audit.result;
}

test("audit measures clean support and catches a loose collar, low sole, sliding plant and one-frame rotation", () => {
  const clean = sample(footAudit(track, probe), () => {});
  assert.deepEqual(clean.flags, []);
  assert.equal(clean.lockedPairs, 10);
  const moved = sample(footAudit(track, { ...probe, rimOffset: () => 0.009 }), (res, world) => {
    world.anLP.x += 0.015;
    world.anLP.y -= 0.012;
    res.pose.n.ankleR += 0.6;
  });
  assert.deepEqual(moved.flags.sort(), ["driftMm", "popDeg", "rimMm", "sinkMm"]);
  assert.equal(moved.peaks.driftMm.side, "L");
  assert.equal(moved.peaks.popDeg.side, "R");
});

test("unlocked travel is not reported as stance drift and invalid angles fail loudly", () => {
  const swing = sample(footAudit(track, probe), (res, world) => {
    res.feet.L.w = 0;
    world.anLP.x += 0.1;
  });
  assert.deepEqual(swing.flags, []);
  assert.throws(() => sample(footAudit(track, probe), res => { res.pose.n.ankleL = NaN; }), /Invalid rimMm/);
});
