import test from "node:test";
import assert from "node:assert/strict";
import { Vector3 } from "../../channel/h3/vendor/three.module.js";
import "../../channel/h3/engine/clips/index.js";
import { compileTrack, evalTrack, worldJoints } from "../../channel/h3/engine/motion-track.js";
import { dimsForRig } from "../../channel/h3/engine/motion-ik.js";
import { loadShoe } from "./foot-fixture.mjs";

const { sole } = await loadShoe();
const vertices = sole.attributes.position;
const up = new Vector3(0, 1, 0);
const flat = () => 0;
const ramp = (x, z) => 0.1 * x + 0.14 * z;

// Independent oracle: project every vertex of the actual bevelled GLB,
// including both edges, rather than reusing the IK support calculation.
function clearance(joints, side, height) {
  const p = new Vector3();
  let min = Infinity;
  for (let i = 0; i < vertices.count; i++) {
    p.fromBufferAttribute(vertices, i).applyQuaternion(joints._F["ft" + side + "Q"])
      .applyAxisAngle(up, joints._yaw).multiplyScalar(joints._dims.scale).add(joints["an" + side + "P"]);
    min = Math.min(min, p.y - height(p.x, p.z));
  }
  return min;
}

function check(clip, distance, height, stairs) {
  const zombie = clip.startsWith("z_");
  const dims = dimsForRig("d", { zombie });
  const seg = { t0: 0, clip, stairs };
  if (distance) Object.assign(seg, { to: [0, distance], arrive: 4 });
  const track = compileTrack({ start: { pos: [0, 0], yaw: 0 }, segs: [seg] },
    { dims, duration: 4, zombie, surfaceAt: height === ramp ? height : undefined });
  const initial = evalTrack(track, 1.5).pose;
  let contacts = 0;
  for (let frame = 0; frame <= 240; frame++) {
    const res = evalTrack(track, frame / 60);
    const joints = worldJoints(track, res);
    for (const side of ["L", "R"]) {
      const gap = clearance(joints, side, height);
      assert.ok(gap >= -0.003, `${clip} ${side} f${frame} sink ${gap}`);
      if (res.feet[side].w > 0.9999 && !res.feet[side].stepping) {
        contacts++;
        assert.ok(gap < 0.005, `${clip} ${side} f${frame} float ${gap}`);
      }
    }
  }
  if (distance || clip.includes("idle")) assert.ok(contacts > 0, clip);
  assert.deepEqual(evalTrack(track, 1.5).pose, initial);
}

for (const [clip, distance] of Object.entries({
  idle_alert: 0, walk: 4.8, run: 13.5, limp: 3.1, z_idle: 0, z_shamble: 2.3, z_run: 13, z_limp: 3.4,
})) {
  test(`${clip} supports both shoe edges on the flat and a compound incline`, () => {
    check(clip, distance, flat);
    check(clip, distance, ramp);
  });
}
for (const clip of ["stairs_up", "stairs_down", "z_stairs_up", "z_stairs_down"]) {
  test(clip + " clears all eight risers and lands on the tread", () => {
    const stairs = { from: [0, 0.2], steps: 8, run: 0.28, rise: clip.endsWith("up") ? 0.17 : -0.17 };
    check(clip, 2.4, (_, z) => Math.max(0, Math.min(8, 1 + Math.floor((z - 0.2) / 0.28))) * stairs.rise, stairs);
  });
}
