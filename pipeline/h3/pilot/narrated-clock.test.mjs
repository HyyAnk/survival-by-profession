import test from "node:test";
import assert from "node:assert/strict";
import { previewClock, checkDay30 } from "./narrated-clock.mjs";
import { day30Stage, day30Times } from "./day30-stage.mjs";

function study() {
  const ids = ["promise", "prints", "doubt", "wait", "click", "call", "turn", "rush", "glass"];
  return {
    format: "h3-narrated-preview/1",
    episode: "H3-E047",
    day: 30,
    source: "concept_v01.md",
    sha256: "test",
    voices: { narrator: "am_michael", evan: "am_onyx" },
    beats: ids.map((id, i) => ({
      id,
      visual: "blocking",
      ...(i < 3
        ? { kind: "narration", text: "A memory.", after: 0.5 }
        : i === 5
          ? { kind: "dialogue", actor: "evan", text: "Over here!", after: 0.2 }
          : { kind: "action", seconds: 3.2 }),
    })),
  };
}
const recordings = { promise: 4, prints: 5, doubt: 4, call: 1.5 };

test("a retake moves the shots, impact and dialogue together without compressing a silent action", () => {
  const input = study();
  checkDay30(input, "test");
  const run = (lengths) => {
    const clock = previewClock(input, lengths);
    const t = day30Times(clock);
    const { scene, cast } = day30Stage(clock, t);
    assert.deepEqual(
      scene.speech.map((s) => s.actor),
      ["evan"],
    );
    assert.equal(scene.speech[0].t0, t.call);
    assert.equal(scene.fx[0].t, t.glass);
    assert.equal(scene.camera.shots.at(-1).t1, clock.duration);
    assert.ok(scene.camera.shots.every((s, i, a) => s.t1 > s.t0 && s.t0 === (a[i - 1]?.t1 ?? 0)));
    assert.ok(cast.actors.stranger.capThumbprints);
    return t;
  };
  const a = run(recordings),
    b = run({ ...recordings, prints: 6.5 });
  for (const id of ["turn", "call", "glass", "rush"]) assert.ok(Math.abs(b[id] - a[id] - 1.5) < 1e-6);
  assert.ok(Math.abs(a.glass - a.rush - 3.2) < 1e-6);
});
test("reject stale outlines, silent text, ambiguous speakers, missing takes and unsafe timing", () => {
  const input = study();
  assert.throws(() => checkDay30(input, "changed"), /Source/);
  assert.throws(() => previewClock(input, {}), /recording/);
  for (const change of [
    (s) => (s.beats[4].text = "read this"),
    (s) => (s.beats[3].seconds = 0),
    (s) => (s.beats[0].id = "wait"),
    (s) => (s.voices.evan = s.voices.narrator),
    (s) => (s.beats[1].actor = "evan"),
    (s) => (s.beats[5].actor = "missing"),
    (s) => (s.beats[0].after = -1),
    (s) => (s.beats[2].id = "../bad"),
    (s) => s.beats.reverse(),
  ]) {
    const changed = study();
    change(changed);
    assert.throws(() => checkDay30(changed, "test"));
  }
  assert.throws(() => day30Times(previewClock(input, { ...recordings, prints: 1 })), /Too short/);
});
