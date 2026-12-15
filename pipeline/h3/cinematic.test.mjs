import { test } from "node:test";
import assert from "node:assert/strict";
import { directCinematic, reviewCinematic } from "./compile/cinematic.mjs";
import { cinematicView } from "./compile/cinematic-view.mjs";
import { paceSequence } from "./compile/pacing.mjs";
import { checkInserts } from "./compile/emphasis.mjs";

function rehearsal() {
  const actor = (sign, hand) => ({
    motion: {
      start: { pos: [sign * 0.43, 0], yaw: (-sign * Math.PI) / 2 },
      segs: [{ t0: 0, clip: "idle_alert" }],
      reach: [
        {
          t0: 4.41,
          t1: 5.38,
          limb: "hand" + hand,
          target: [sign * 0.046, 1.21, 0],
          hand: "grip",
          fade: 0.42,
          fadeOut: 0.24,
          lean: 0.18,
        },
      ],
    },
  });
  const pair = {
    t0: 0,
    t1: 7,
    frame: { two: ["a", "b"], from: 0, size: 1.92, shift: [0, -0.22] },
    subjects: ["a", "b"],
    lens: 40,
    follow: "still",
    intent: "dialogue",
  };
  const end = {
    t0: 7,
    t1: 12,
    frame: { on: "a", from: 45, size: 2.6 },
    subjects: ["a"],
    lens: 35,
    follow: "still",
    intent: "observe",
  };
  const scene = {
    duration: 12,
    camera: { shots: [pair, end], fov: 50 },
    actors: { a: actor(-1, "R"), b: actor(1, "L") },
  };
  const cast = { rig: "d", actors: { a: {}, b: {} } },
    world = { prefabs: [] };
  const r = {
    line: "exchange",
    actor: "a",
    to: "b",
    give: "keys",
    fromHand: "R",
    toHand: "L",
    contact: 5,
    arrive: 3,
    t0: 2,
    t1: 6,
  };
  const line = { id: r.line, a: 2, b: 6, direction: { actor: "a", spatial: r, camera: "detail" }, spatialPlan: r };
  const run = (lines = [line]) => directCinematic(scene, cast, world, lines);
  return { run, scene, cast, world, line, pair, end };
}

test("V3 cuts on the actual exchange, then holds the recipient on the same side", () => {
  const { run, scene, cast, world, line } = rehearsal();
  const actors = structuredClone(scene.actors);
  const [result] = run(),
    shots = scene.camera.shots;
  assert.equal(result.status, "planned", result.reason);
  assert.equal(result.reaction, "b");
  assert.equal(shots.length, 4);
  assert.ok(Math.abs(checkInserts(shots, scene.duration) - 0.88) < 1e-6);
  const view = cinematicView(scene, cast, world);
  for (const s of shots.slice(0, 3)) assert.ok(view.camera(s, s.t0).pos[2] > 0);
  assert.ok(view.hands(shots[1], line.spatialPlan) > 0.045);
  for (let i = 1; i < shots.length; i++) assert.equal(shots[i - 1].t1, shots[i].t0);
  assert.deepEqual(scene.actors, actors);
  assert.equal(shots.at(-1).t1, scene.duration);
});

test("V3 respects speech, existing accents, short scenes, memory, manual and vehicle shots", () => {
  for (const patch of [
    (x) => (x.scene.speech = [{ actor: "a", t0: 4.9, t1: 5.4 }]),
    (x) => Object.assign(x.end, { emphasis: "face", beat: "reaction" }),
    (x) => {
      x.scene.duration = 8;
      x.end.t1 = 8;
    },
    (x) => (x.pair.look = "memory"),
    (x) => (x.pair.locked = true),
    (x) => (x.pair.frame = { vehicle: "car" }),
    (x) => {
      delete x.pair.frame;
      x.pair.pos0 = [0, 1, 2];
    },
    (x) => x.world.prefabs.push({ type: "wall_box", pos: [0, 1, 0], size: [8, 4, 8] }),
  ]) {
    const x = rehearsal();
    patch(x);
    const before = structuredClone(x.scene.camera);
    const [r] = x.run();
    assert.equal(r.status, "held");
    assert.deepEqual(x.scene.camera, before);
    const gaps = [];
    reviewCinematic(x.scene, { scene: 1, cinematic: [r] }, [], (_, g) => gaps.push(g));
    assert.equal(gaps[0].line, "exchange");
  }
});

test("V3 does not cut to the receiver over a different speaker and honors hold", () => {
  const { scene, line, run } = rehearsal();
  line.direction.camera = "hold";
  assert.deepEqual(run(), []);
  assert.equal(scene.camera.shots.length, 2);
  delete line.direction.camera;
  scene.speech = [{ actor: "a", t0: 5.6, t1: 6.5 }];
  assert.equal(run()[0].reaction, null);
  assert.ok(scene.camera.shots[2].frame.two);
});

test("V3 joins an adjacent recipient reaction without a flash of the old two-shot", () => {
  const { scene, pair, end, run } = rehearsal();
  pair.t1 = end.t0 = 5.95;
  Object.assign(end, { intent: "reaction", subjects: ["b"], frame: { on: "b", from: -45, size: 1.6 } });
  assert.equal(run()[0].reaction, "b");
  assert.equal(scene.camera.shots.length, 3);
  assert.equal(scene.camera.shots[2].t0, scene.camera.shots[1].t1);
});

test("V3 keeps a directed single through pacing and reports lost visibility after repairs", () => {
  const { run, scene, end } = rehearsal();
  const line = { id: "nod", a: 7, b: 12, direction: { actor: "a", camera: "reaction" } };
  assert.equal(
    paceSequence([
      { ...end, t0: 5, t1: 7 },
      { ...end, cameraCue: true },
    ]).length,
    2,
  );
  const decisions = run([line]);
  assert.equal(decisions[0].status, "planned", decisions[0].reason);
  assert.equal(end.cinematic.focus, "a");
  const gaps = [];
  reviewCinematic(
    scene,
    { cinematic: decisions, scene: 1 },
    [{ shot: 1, framing: { visibility: { a: 0.3 }, cropped: 0 } }],
    (_, g) => gaps.push(g),
  );
  assert.equal(gaps[0].kind, "camera");
  assert.equal(decisions[0].status, "review");
});

test("V3 moves a two-shot in front of a wall while keeping both speakers visible", () => {
  const { run, pair, world } = rehearsal();
  world.prefabs.push({ type: "wall_box", pos: [0, 1.5, 3], size: [10, 3, 0.15] });
  const [decision] = run([{ id: "talk", a: 1, b: 2, dialogue: true }]);
  assert.deepEqual(decision.pair, ["a", "b"]);
  assert.equal(pair.lens, 28);
  assert.equal(pair.frame.swing, 0);
});

test("V3 follows a walking subject without a push-in", () => {
  const { run, scene, end } = rehearsal();
  scene.actors.a.motion.segs.push({ t0: 7, clip: "walk", to: [-2, 0], arrive: 10 });
  const [result] = run([{ id: "move", a: 7, b: 12, direction: { actor: "a", camera: "follow" } }]);
  assert.equal(result.status, "planned", result.reason);
  assert.equal(end.follow, "pan");
  assert.ok(end.frame.size >= 2.7 && !end.move);
});
