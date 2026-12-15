import { test } from "node:test";
import assert from "node:assert/strict";
import { auditFilm, filmSummary, finishFilmQA, qualityLines } from "./compile/film-qa.mjs";
import { filmView } from "./compile/film-view.mjs";

function sample() {
  const actor = (z) => ({ motion: { start: { pos: [0, z], yaw: 0 }, segs: [{ t0: 0, clip: "idle_alert" }] } });
  const shot = {
    t0: 0,
    t1: 3,
    frame: { on: "a", size: 3, from: 0, height: 1.65 },
    subjects: ["a"],
    lens: 35,
    follow: "still",
  };
  const scene = {
    duration: 3,
    camera: { shots: [shot], fov: 50 },
    actors: { a: actor(0), b: actor(0.9) },
    speech: [{ actor: "a", line: "line", t0: 0, t1: 3 }],
  };
  const gate = { errors: [], warnings: [], report: [{ framing: { cropped: 0, visibility: { a: 1 } } }] };
  return {
    scene,
    shot,
    gate,
    cast: { rig: "d", actors: { a: {}, b: {} } },
    world: { prefabs: [] },
    records: [],
    performances: [],
    lines: [{ id: "line", a: 0, b: 3 }],
    validate: async () => structuredClone(gate),
  };
}

test("a foreground actor obscures the speaker until a validated angle change", async () => {
  const x = sample(),
    before = structuredClone(x.scene.actors);
  const { qa } = await auditFilm(x);
  assert.equal(qa.repairs.length, 1, JSON.stringify(qa));
  assert.equal(qa.repairs[0].resolved[0].visible, 0);
  assert.equal(qa.checks[0].ok, true);
  assert.notEqual(x.scene.camera.shots[0].frame.from, 0);
  assert.deepEqual(x.scene.actors, before);
  assert.equal((await auditFilm(x)).qa.repairs.length, 0);
});

test("keep the original on gate errors, new warnings or coverage loss", async () => {
  for (const patch of [
    { errors: ["wall"] },
    { warnings: ["new"] },
    { report: [{ framing: { cropped: 0, visibility: { a: 0.95 } } }] },
  ]) {
    const x = sample();
    x.validate = async () => ({ ...x.gate, ...patch });
    const { qa, gate } = await auditFilm(x);
    assert.equal(gate, x.gate);
    assert.equal(x.scene.camera.shots[0], x.shot);
    const stage = { scene: 1, gaps: [], todo: [] };
    finishFilmQA(stage, qa, gate, (s, g) => s.gaps.push(g));
    assert.equal(qa.status, "review");
    assert.equal(stage.gaps[0].line, "line");
    assert.equal(stage.gaps[0].kind, "film-qa");
  }
});

test("manual, authored motion, hold and contact shots stay untouched", async () => {
  for (const change of [
    (x) => (x.shot.locked = true),
    (x) => (x.scene.hand = true),
    (x) => (x.shot.move = "push"),
    (x) => (x.lines[0].direction = { camera: "hold" }),
    (x) => (x.lines[0].spatialPlan = {}),
  ]) {
    const x = sample();
    change(x);
    x.validate = () => assert.fail("attempted override");
    assert.equal((await auditFilm(x)).qa.repairs.length, 0);
  }
});

test("a responding extra out of frame still turned and a one-sample glimpse is insufficient", () => {
  const x = sample();
  const sim = {
    members: [{ idx: 0, crowdId: "group", height: 1, t0: 0 }],
    evalMember: (_, t) => ({
      visible: true,
      alive: true,
      fallAge: -1,
      x: t > 1.8 ? 0.65 : 80,
      y: 0,
      z: 0,
      yaw: t > 0.1 ? 1 : 0,
    }),
  };
  const view = filmView(x.scene, x.cast, x.world, sim);
  const c = { code: "LISTENERS", group: "group", expected: 1, t0: 0, t1: 2 };
  const r = view.measure(x.shot, c);
  assert.deepEqual([r.turned, r.visible, r.ok], [1, 0, false]);
  assert.equal(view.measure(x.shot, { ...c, t1: 3 }).ok, true);
});

test("kept and missing stages never inflate the checked count", () => {
  const stages = [
    { id: "a", filmQA: { status: "pass", repairs: [], checks: [], warnings: [], unfinished: 0 }, gaps: [] },
    { id: "b", kept: true },
  ];
  const result = filmSummary(stages, 3);
  assert.equal(result.status, "partial");
  assert.equal(result.unchecked, 2);
  assert.match(qualityLines(result, stages).join("\n"), /not rechecked/);
  assert.equal(filmSummary([], 0).status, "partial");
  assert.equal(filmSummary([stages[0]], 1, [{ kind: "item" }]).status, "review");
  assert.equal(filmSummary([{ filmQA: { status: "blocked", repairs: [] } }], 1).status, "blocked");
});
