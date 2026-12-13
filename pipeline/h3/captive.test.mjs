import test from "node:test";
import assert from "node:assert/strict";
import "../../channel/h3/engine/clips/index.js";
import { CAPTIVE_CLIPS } from "../../channel/h3/engine/clips/captive.js";
import { RESTRAINT_ACTIONS } from "../../channel/h3/engine/clips/restraint-actions.js";
import { getClip } from "../../channel/h3/engine/motion.js";
import { dimsForRig } from "../../channel/h3/engine/motion-ik.js";
import { compileSceneTracks, evalTrack, trackEvents, worldJoints } from "../../channel/h3/engine/motion-track.js";
import { cast, scene } from "./restraint-demo.mjs";

const dims = () => dimsForRig("d");
const demo = compileSceneTracks(scene, Object.entries(cast.actors), dims);
const at = (track, t) => worldJoints(track, evalTrack(track, t));

test("all 19 performances register separately and stay finite over a full cycle", () => {
  const clips = [...CAPTIVE_CLIPS, ...RESTRAINT_ACTIONS];
  assert.equal(new Set(clips.map(c => c.name)).size, 19);
  assert.notEqual(getClip("break_free"), getClip("bound_break_free"));
  for (const { name, dur, label } of clips) {
    assert.equal(getClip(name).label, label);
    const actor = { motion: { start: { pos: [0, 0], yaw: 0 }, segs: [{ t0: 0, clip: name }] } };
    const track = compileSceneTracks({ duration: dur, actors: { a: actor } }, [["a", {}]], dims).get("a");
    for (let i = 0; i < 40; i++) {
      const j = at(track, i * dur / 40);
      for (const [key, p] of Object.entries(j)) {
        if (key.endsWith("P")) assert.ok(p.toArray().every(Number.isFinite), name + " " + key);
      }
      if (/^bound_/.test(name) && name !== "bound_break_free") {
        const span = j.haLP.distanceTo(j.haRP);
        assert.ok(span > 0.135 && span < 0.205, name + " wrist span " + span);
        if (name.startsWith("bound_back_")) assert.ok(j.haLP.z < j.chestP.z - 0.12, name);
      }
      if (name.endsWith("_kneel")) {
        for (const k of [j.knLP, j.knRP]) assert.ok(Math.abs(k.y - j._dims.limbR * j._dims.scale) < 0.003);
      }
      if (name.endsWith("_lie")) {
        assert.ok(j.anLP.distanceTo(j.anRP) < 0.18);
        assert.ok(j.headP.y < 0.35);
      }
    }
  }
});

test("paired contact markers coincide before the arms separate, front and rear", () => {
  for (const id of ["front", "rear"]) {
    const subject = demo.get(id), helper = demo.get(id + "_helper");
    const marker = (track, name) => trackEvents(track).find(e => e.name === name).t;
    for (const [action, reaction] of [["cuff_close", "cuff_close"], ["cuff_open", "wrists_free"]]) {
      const t = marker(helper, action);
      assert.ok(Math.abs(t - marker(subject, reaction)) < 1e-6);
      const a = at(subject, t), b = at(helper, t);
      assert.ok(a.haLP.distanceTo(a.haRP) < 0.19);
      for (const hand of [b.haRP, b.haLP]) {
        assert.ok(Math.min(hand.distanceTo(a.haLP), hand.distanceTo(a.haRP)) < 0.125, id + " " + action);
      }
      if (action === "cuff_open") {
        const free = at(subject, t + 0.37);
        assert.ok(free.haLP.distanceTo(free.haRP) > 0.32);
      }
    }
  }
});

test("escort keeps its contact on the moving elbow while both actors step together", () => {
  const guard = demo.get("guard"), walker = demo.get("walker");
  for (let i = 0; i < 85; i++) {
    const t = 14.18 + i / 30, a = at(walker, t), b = at(guard, t);
    assert.ok(Math.abs(b.haRP.distanceTo(a.elLP) - 0.075) < 0.004);
    assert.equal(evalTrack(guard, t).hands.R, "grab");
    for (const foot of ["anLP", "anRP"]) {
      assert.ok(Math.abs(a[foot].y - b[foot].y) < 0.003);
      assert.ok(Math.abs(a[foot].z - b[foot].z - 0.16) < 0.003);
    }
  }
});
