import assert from "node:assert/strict";
import test from "node:test";
import { filmExpression } from "../../channel/h3/engine/character-expression.js";
import { createFigure3, richFace } from "../../channel/h3/engine/rig3.js";
import { applySpeech, compileSpeech } from "../../channel/h3/engine/speech.js";

// Record the real rig's drawing commands without a DOM, a WebGL context or a GPU.
function canvas() {
  const calls = [];
  const ctx = { createRadialGradient: () => ({ addColorStop() {} }) };
  for (const name of ["beginPath", "moveTo", "lineTo", "quadraticCurveTo", "ellipse", "closePath",
    "stroke", "fill", "clip", "fillRect", "save", "restore", "translate", "rotate"]) {
    ctx[name] = (...args) => {
      assert.ok(args.every(Number.isFinite), `invalid coordinate in ${name}`);
      calls.push([name, ...args]);
    };
  }
  return { getContext: () => ctx, calls };
}

const originalDocument = globalThis.document;
test.before(() => { globalThis.document = { createElement: canvas }; });
test.after(() => {
  if (originalDocument === undefined) delete globalThis.document;
  else globalThis.document = originalDocument;
});

function live(expr, level, glasses = null) {
  return richFace(expr, false, glasses, level, true).map;
}

function features(map) {
  const { calls } = map.image;
  const start = calls.findIndex(([op, , y]) => op === "moveTo" && y > 350);
  assert.ok(start > 0);
  return { eyes: calls.slice(0, start), mouth: calls.slice(start) };
}

test("film shares the unchanged resting faces and isolates revised ones in both seek directions", () => {
  for (const [expr, dead] of [["calm", false], ["blink", false], ["dead_snarl", true], ["dead_closed", true]]) {
    assert.equal(richFace(expr, dead, null, 0, true), richFace(expr, dead));
  }
  const legacy = richFace("focused", false);
  const frame = live("focused", 0);
  assert.notEqual(frame, legacy.map);
  assert.notDeepEqual(frame.image.calls, legacy.map.image.calls);
  live("grim", 2);
  assert.equal(live("focused", 0), frame);
  assert.equal(richFace("focused", false), legacy);
  assert.equal(filmExpression("unknown", false, 2), null);
});

test("three speech openings keep brows, lids and pupils still across a syllable", () => {
  const poses = ["calm", "blink", "focused", "grim", "shout", "panic", "surprised", "sad", "happy"];
  const eyes = new Set();
  for (const expr of poses) {
    const resting = features(live(expr, 0));
    eyes.add(JSON.stringify(resting.eyes));
    let lastBottom = 0;
    for (const level of [1, 2, 3]) {
      const frame = features(live(expr, level));
      assert.deepEqual(frame.eyes, resting.eyes, expr);
      const bottom = Math.max(...frame.mouth.filter(([op]) => op === "quadraticCurveTo").map((p) => p[4]));
      assert.ok(bottom > lastBottom && bottom < 470, `${expr} level ${level}`);
      lastBottom = bottom;
    }
  }
  assert.equal(eyes.size, poses.length);
  assert.deepEqual(features(live("blink", 2)).mouth, features(live("calm", 2)).mouth);
});

test("glasses stay above the moving features and keep their own cache key", () => {
  for (const expr of ["focused", "happy", "panic", "blink"]) {
    const frame = live(expr, 2, "#34455a");
    const plain = live(expr, 2);
    assert.deepEqual(frame.image.calls.slice(0, plain.image.calls.length), plain.image.calls);
    const extra = frame.image.calls.slice(plain.image.calls.length);
    assert.equal(extra.filter(([op]) => op === "ellipse").length, 2);
    assert.notEqual(frame, live(expr, 2, "#4f5251"));
  }
});

test("the undead never speak, both eye maps follow the bite and stay dark when closed", () => {
  const film = (expr, k) => richFace(expr, true, "#34455a", k, true);
  const eyeHeights = [];
  for (const expr of ["bite_open", "bite", "bite_snap"]) {
    const frame = film(expr, 0);
    assert.equal(frame, film(expr, 3));
    const height = (tex) => tex.image.calls.find(([op]) => op === "ellipse")[4];
    assert.equal(height(frame.map) - height(frame.glow), 3);
    eyeHeights.push(height(frame.map));
  }
  assert.ok(eyeHeights[0] > eyeHeights[1] && eyeHeights[1] > eyeHeights[2]);
  for (const expr of ["dead_closed", "dead_blind"]) {
    assert.deepEqual(film(expr, 2).glow.image.calls, [["fillRect", 0, 0, 512, 512]]);
  }
});

test("the dialogue envelope drives the actual rig through blinks, silence, death and reverse seeks", () => {
  const actor = createFigure3({ expr: "focused" }, { cinematic: true });
  const cast = new Map([["a", actor]]);
  const speech = compileSpeech({ speech: [{ actor: "a", t0: 1, t1: 2, env: "0123210" }] });
  const seek = (t, expr) => {
    actor.setExpr(expr);
    applySpeech(speech, cast, t);
    return actor.faceMat.map;
  };
  const start = actor.faceMat.map;
  const peak = seek(1.11, "focused");
  assert.equal(peak, live("focused", 3));
  assert.equal(seek(1.14, "blink"), live("blink", 2));
  assert.equal(seek(1.18, "dead_closed"), live("dead_closed", 0));
  assert.equal(seek(2.2, "focused"), start);
  assert.equal(seek(1.11, "focused"), peak);
  actor.root.visible = false;
  assert.equal(seek(1.11, "focused"), start);
});
