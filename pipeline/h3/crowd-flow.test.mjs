import { test } from "node:test";
import assert from "node:assert/strict";
import { compileCrowds } from "../../channel/h3/engine/crowd-sim.js";
import { checkFlow } from "../../channel/h3/engine/crowd-flow.js";
import { directCrowds, directedGroup } from "./compile/crowd-direction.mjs";

const people = Array.from({ length: 16 }, (_, i) => ({ pos: [(i % 4) - 1.5, 1 + Math.floor(i / 4)], yaw: 0 }));
const living = { id: "families", kind: "living", members: people, seed: 23 };
const simulate = (crowds) =>
  compileCrowds({ sceneSpec: { duration: 6, crowds }, world: { prefabs: [] }, actorPosFn: () => ({ x: 0, z: -2 }) });
test("only four of sixteen listeners turn, with staggered onsets and deterministic seek", () => {
  const crowd = { ...living, behavior: [{ action: "listen", t: 1, actor: "nell", responders: 4 }] };
  const sim = simulate([crowd]);
  const turned = (t) => sim.members.map((m) => sim.evalMember(m.idx, t).yaw).filter((y) => Math.abs(y) > 0.01);
  assert.equal(turned(0.99).length, 0);
  const final = turned(5.9);
  assert.equal(final.length, 4);
  assert.ok([1.2, 1.3, 1.4, 1.5].some((t) => turned(t).length > 0 && turned(t).length < 4));
  assert.deepEqual(turned(5.9), final);
  assert.deepEqual(sim.evalMember(2, 4), simulate([crowd]).evalMember(2, 4));
  assert.equal(simulate([living]).members.length, 16);
});
test("locked or independently animated doors do not open or start an automatic exit", () => {
  for (const spec of [
    { state: "locked" },
    { state: "closed", venueDoors: [] },
    { state: "closed", openAnim: { openStart: 2, closeStart: 4 } },
    { state: "closed", openAnim: { openStart: 8 } },
  ]) {
    const door = { id: "gate", type: "hinged_door", pos: [0, 0, 0], ...spec };
    const before = structuredClone(door);
    const scene = { actors: { nell: {} }, crowds: [{ ...living, count: 16 }] };
    const line = {
      id: "x",
      a: 1,
      b: 4,
      direction: { actor: "nell", crowd: { group: "families", action: "pass", door: "gate", open: true } },
    };
    const issues = [];
    const record = directCrowds(
      scene,
      { prefabs: [door] },
      [line],
      [{ id: "families", who: "families", total: 16, living: true }],
      (r) => issues.push(r),
    )[0];
    assert.equal(issues.length, 1);
    assert.equal(record.status, "blocked");
    assert.deepEqual(door, before);
    assert.deepEqual(scene.crowds[0].behavior, [{ action: "hold", t: 0 }]);
  }
});
test("ambiguous counts, invalid references and out-of-order cues are not trusted", () => {
  const lines = [{ direction: { crowd: { group: "six helpers", action: "listen", count: 7 } } }];
  assert.equal(directedGroup(lines, "six helpers", { n: 6, noun: "helpers" }, false), undefined);
  assert.equal(directedGroup(lines, "six helpers", null, true), undefined);
  const listen = { t: 2, actor: "nell", action: "listen" };
  for (const behavior of [
    [],
    [listen, listen],
    [{ ...listen, actor: "unknown" }],
    [{ ...listen, responders: 17 }],
    [{ t: 1, action: "queue", door: "other" }],
  ])
    assert.ok(checkFlow({ ...living, behavior }, new Map(), new Set(["nell"])));
});
