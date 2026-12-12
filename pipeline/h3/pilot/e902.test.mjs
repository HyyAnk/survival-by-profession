// Run after prepare.mjs. These checks use H3's actual rig D forward kinematics.
import fs from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { ROOT, readJson } from "../../lib/common.mjs";
import "../../../channel/h3/engine/clips/index.js";
import { compileSceneTracks, evalTrack, worldJoints } from "../../../channel/h3/engine/motion-track.js";
import { dimsForRig } from "../../../channel/h3/engine/motion-ik.js";
import { trackerFrame } from "../../../channel/h3/engine/tracker-frame.js";

const get = (stage, file) => readJson(path.join(ROOT, "episodes/_h3_pilot", stage, file + ".json"));

if (!fs.existsSync(path.join(ROOT, "episodes", "_h3_pilot"))) {
  test.skip("E902 e902 needs the local recording and prepared takes (docs/h3-e902-phase3.md)");
} else {
  test("HUD and both physical screens follow the recorded lines, even after a backward seek", () => {
    const scene = get("control", "scene");
    const screens = get("control", "world").prefabs.map(p => p.screen).filter(s => s?.tracker);
    assert.equal(screens.length, 2);
    for (const panel of [...screens, ...scene.overlays.shows]) {
      assert.equal(panel.tracker.identity.line, "s1_044");
      assert.equal(panel.tracker.loss.line, "s1_045");
      for (const t of [29, 22.42, 26.56, 26.58, 24.77, 24.76, 0]) {
        const visible = trackerFrame(panel, t);
        const dot = visible.dots.find(d => d.id === "U-9");
        assert.equal(Boolean(dot.label), t >= 24.77);
        assert.equal(Boolean(dot.offAt), t >= 26.573);
        assert.equal(visible.footer.includes("LOST"), t >= 26.573);
        assert.equal(visible.rings.length, Number(t >= 26.573));
      }
    }
  });

  test("seats, hatch and staggered reaction in the two rendered custody excerpts", t => {
    const scene = get("custody", "scene"), cast = get("custody", "cast"), world = get("custody", "world");
    const tracks = compileSceneTracks(scene, Object.entries(cast.actors),
      (id, cfg) => dimsForRig(cfg.rig ?? cast.rig, cfg), null, world);
    const joint = (id, frame) => {
      const track = tracks.get(id);
      return worldJoints(track, evalTrack(track, frame / 30));
    };
    const bench = world.prefabs.find(p => p.id === "bench_bench");
    let drift = 0;
    for (let f = 0; f < 195; f++) for (const [id, side] of [["dead2", 1], ["dead3", -1]]) {
      const hip = joint(id, f).pelvisP;
      drift = Math.max(drift, Math.hypot(hip.x - bench.pos[0] - side * bench.width / 4, hip.z - bench.pos[2]));
      assert.ok(Math.abs(hip.y - bench.seatH - 0.095) < 0.025, id + " off seat at " + f);
    }
    assert.ok(drift < 0.04, "hip drift in metres " + drift);
    const door = world.prefabs.find(p => p.id === "cell_hatches");
    assert.equal(door.openHatch, true);
    const [x, y, z] = door.pos;
    const dims = tracks.get("dead5").dims;
    let clearance = Infinity, forward = Infinity, margin = Infinity;
    for (let f = 756; f < 879; f++) {
      const pose = joint("dead5", f);
      clearance = Math.min(clearance, z - 0.04 - pose.headP.z - dims.scale * dims.headR);
      for (const side of ["L", "R"]) {
        const hand = pose["ha" + side + "P"], elbow = pose["el" + side + "P"];
        forward = Math.min(forward, hand.z - z - 0.04);
        for (const face of [z - 0.04, z + 0.04]) {
          const u = (face - elbow.z) / (hand.z - elbow.z);
          assert.ok(u >= 0 && u <= 1, "forearm misses hatch at frame " + f);
          const point = elbow.clone().lerp(hand, u);
          const free = Math.min(door.glassWidth / 2 - Math.abs(point.x - x),
            door.glassHeight / 2 - Math.abs(point.y - (y + door.height / 2 + door.glassY)));
          margin = Math.min(margin, free - dims.scale * dims.limbR);
        }
      }
    }
    t.diagnostic(JSON.stringify({ drift, clearance, forward, margin }));
    assert.ok(clearance > 0 && forward > 0 && margin > 0);
    const { event, reactions } = get("custody", "analysis").notes;
    assert.deepEqual(reactions.map(r => r.actor), ["you", "pruitt", "officer1"]);
    for (const [id, { motion }] of Object.entries(scene.actors)) {
      const cues = (motion.look || []).filter(k => k.event === event.id);
      const expected = reactions.find(r => r.actor === id);
      assert.equal(cues.length, Number(Boolean(expected)));
      if (expected) assert.ok(cues[0].t0 > event.time && cues[0].t0 === expected.t0);
    }
  });
}
