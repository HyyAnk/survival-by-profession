import test from "node:test";
import assert from "node:assert/strict";
import { getClip } from "../../channel/h3/engine/clips/index.js";
import { compileSceneProps } from "./compile/props.mjs";
import { compileTrack, evalTrack, preIKPose } from "../../channel/h3/engine/motion-track.js";
import { dimsForRig } from "../../channel/h3/engine/motion-ik.js";
import { layerHands } from "../../channel/h3/engine/prop-layers.js";
import { MASKS, cloneQPose } from "../../channel/h3/engine/motion.js";

const dims = dimsForRig();
const opts = { dims, duration: 9, seed: 1.3 };
function sceneFor(hands, extra = {}, fights = []) {
  const motion = { segs: [{ t0: 0, clip: "idle_alert" }], ...extra };
  const { items } = compileSceneProps({
    people: [{ id: "you", hands }],
    props: [],
    L: [],
    D: 9,
    tr: new Map([["you", motion]]),
    fights,
  });
  return { motion, items };
}

test("P0 • generated stance and preview have the same animated channels", () => {
  for (const R of ["pistol", "carbine", "bat", "knife"]) {
    const { motion } = sceneFor({ R, stances: { R: "ready" } });
    const seg = motion.layers[0].segs[0];
    const preview = compileTrack(
      { segs: motion.segs, upper: [{ t0: 0, clip: seg.clip, fade: seg.fade, clipMask: true }] },
      opts,
    );
    const generated = compileTrack(motion, opts);
    assert.ok(getClip(seg.clip));
    for (const t of [0.05, 1.65, 3.1]) {
      assert.deepEqual(preIKPose(generated, t), preIKPose(preview, t), R);
      assert.deepEqual(evalTrack(generated, t).hands, evalTrack(preview, t).hands);
    }
  }
});

test("P0 • a second item keeps its own arm and hand shape", () => {
  const { motion } = sceneFor({ R: "pistol", L: "riot_shield", stances: { R: "ready", L: "ready" } });
  assert.deepEqual(
    motion.layers.map((l) => l.mask),
    ["armL", "armR"],
  );
  assert.ok(motion.layers.every((l) => !l.segs[0].clipMask));
  assert.deepEqual(layerHands("open", { L: "cup", R: "grip" }, MASKS.armR), { L: "open", R: "grip" });
  assert.equal(layerHands("flat", null, MASKS.armL), "flat");
  assert.equal(evalTrack(compileTrack(motion, opts), 1).hands.L, "grip");
});

import { fkPose } from "../../channel/h3/engine/motion-ik.js";
import { easePropWrist, wristBend } from "../../channel/h3/engine/prop-wrist.js";

test("P1 • elbow correction reduces bend without moving either contact", () => {
  for (const [clip, weapon] of [
    ["pistol_low", "pistol"],
    ["longgun_ready", "longgun"],
    ["phone_to_ear", null],
  ]) {
    const track = compileTrack(
      { segs: [{ t0: 0, clip: "idle_alert" }], upper: [{ t0: 0, clip, clipMask: true }] },
      { ...opts, weapon },
    );
    let gain = 0;
    for (const t of [0.08, 1.65, 3.2, 0.5]) {
      const a = evalTrack(track, t).pose,
        b = cloneQPose(a);
      for (const side of ["L", "R"]) easePropWrist(b, side, dims, 1);
      const A = fkPose(a, dims),
        B = fkPose(b, dims);
      for (const s of ["L", "R"]) {
        const k = "ha" + s;
        assert.ok(A[k + "P"].distanceTo(B[k + "P"]) < 1e-6);
        assert.ok(A[k + "Q"].angleTo(B[k + "Q"]) < 1e-6);
        const improvement = wristBend(a.q["wrist" + s]) - wristBend(b.q["wrist" + s]);
        assert.ok(improvement >= -1e-7);
        gain += improvement;
      }
    }
    if (weapon) assert.ok(gain > 0.001, clip);
  }
});

import { HANDHELD, itemStanceSpec } from "../../channel/h3/engine/prop-catalog.js";

test("P2 • catalogue resolves on both sides and produces finite poses", () => {
  const groups = [
    "pistol",
    "flare_pistol",
    "carbine",
    "shotgun",
    "hunting_rifle",
    "bat",
    "baton",
    "hammer",
    "axe",
    "knife",
    "sword",
    "pry_bar",
    "pole_tool",
    "riot_shield",
    "crate",
    ...Object.keys(HANDHELD),
  ];
  for (const id of groups)
    for (const side of ["L", "R"]) {
      const spec = itemStanceSpec(id, null, false, side);
      for (const clip of [spec.carryClip, spec.readyClip]) {
        const c = getClip(clip);
        assert.ok(c, clip);
        if (HANDHELD[id]) assert.equal(c.mask, "arm" + side);
        const tr = compileTrack(
          { segs: [{ t0: 0, clip: "idle_alert" }], upper: [{ t0: 0, clip, clipMask: true }] },
          { ...opts, duration: 1 },
        );
        const p = evalTrack(tr, 0.7).pose;
        assert.ok([...Object.values(p.n), ...Object.values(p.q).flatMap((q) => q.toArray())].every(Number.isFinite), clip);
      }
    }
});

test("P2 • everyday items compile independently and respect stow", () => {
  const { motion } = sceneFor({ L: "radio", R: "phone", stances: { L: "ready" } });
  assert.deepEqual(
    motion.layers.map((l) => l.segs[0].clip),
    ["present_radio_l", "hold_phone_r"],
  );
  const hidden = sceneFor({ R: "radio", stances: { R: "stowed" } });
  assert.equal(hidden.items[0].attach[0].mode, "stow");
  assert.ok(!hidden.motion.layers?.length);
  assert.equal(itemStanceSpec("flashlight", "headlamp"), null);
});

test("P3 • merged busy windows yield once and restore the declared state", () => {
  const upper = [
    { t0: 0, clip: "carry_box" },
    { t0: 2, clip: "reach_forward" },
    { t0: 3, clip: null },
  ];
  const { motion, items } = sceneFor({ R: "bottle", stances: { R: "engage" } }, { upper });
  assert.deepEqual(
    items[0].attach.map((s) => s.mode),
    ["stow", "hand"],
  );
  assert.equal(motion.layers[0].segs.at(-1).clip, "present_bottle_r");
  assert.ok(motion.layers[0].segs[0].t0 >= 3);
  const phone = sceneFor(
    { R: "phone" },
    {
      upper: [
        { t0: 1, clip: "phone_to_ear" },
        { t0: 3, clip: null },
      ],
    },
  );
  assert.equal(phone.items[0].attach.length, 1);
  assert.deepEqual(
    phone.motion.layers[0].segs.map((s) => s.clip),
    ["hold_phone_r", null, "hold_phone_r"],
  );
});

test("P3 • carry, present, release and resume are continuous and seekable on four bases", () => {
  for (const clip of ["idle_alert", "walk", "run", "sit_chair"]) {
    const { motion } = sceneFor({ R: "radio" }, { segs: [{ t0: 0, clip, treadmill: true }] }, [{ t0: 3, t1: 4 }]);
    const tr = compileTrack(motion, opts);
    const sample = (t) => evalTrack(tr, t).pose;
    for (const { t0 } of motion.layers[0].segs.slice(1)) {
      const a = sample(t0 - 0.0001),
        b = sample(t0 + 0.0001);
      assert.ok(a.q.shR.angleTo(b.q.shR) < 0.01, clip);
      assert.ok(Math.abs(a.n.elR - b.n.elR) < 0.01, clip);
      sample(6);
      assert.deepEqual(a, sample(t0 - 0.0001));
    }
    assert.equal(motion.layers[0].segs.at(-1).clip, "hold_radio_r");
  }
});

import { PROP_MOODS } from "../../channel/h3/engine/prop-acting.js";
test("P4 • six performances are bounded, deterministic and preserve foot placement", () => {
  const make = (propMood, seed = 2) =>
    compileTrack(
      { propMood, segs: [{ t0: 0, clip: "stand_relaxed" }], upper: [{ t0: 0, clip: "present_radio_r", clipMask: true }] },
      { ...opts, seed },
    );
  const baseline = evalTrack(make("relaxed"), 1.2);
  const styles = new Set();
  for (const key of PROP_MOODS) {
    const track = make(key);
    const a = evalTrack(track, 1.2);
    evalTrack(track, 2.4);
    assert.deepEqual(evalTrack(track, 1.2).pose, a.pose);
    const A = fkPose(a.pose, dims),
      B = fkPose(baseline.pose, dims);
    assert.ok(A.anLP.distanceTo(B.anLP) < 1e-6 && A.anRP.distanceTo(B.anRP) < 1e-6);
    assert.ok(A.chestQ.angleTo(B.chestQ) < 0.3);
    styles.add(a.pose.q.upChestRot.toArray().join(","));
  }
  assert.equal(styles.size, 6);
  assert.notDeepEqual(evalTrack(make("relaxed", 4), 1.2).pose.q.headRot, baseline.pose.q.headRot);
  assert.throws(() => make("missing"), /Unknown prop mood/);
});
