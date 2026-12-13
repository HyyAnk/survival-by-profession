import test from "node:test";
import assert from "node:assert/strict";
import { clipCatalog } from "../../channel/h3/engine/clips/index.js";
import { ZOMBIE_BOUND_CLIPS } from "../../channel/h3/engine/clips/zombie-bound.js";
import { compileSceneTracks, evalTrack, trackEvents, worldJoints } from "../../channel/h3/engine/motion-track.js";
import { dimsForRig } from "../../channel/h3/engine/motion-ik.js";
import { restraintErrors } from "../../channel/h3/engine/restraint-state.js";
import { compileSurvival } from "./compile/survival.mjs";
import { cast, scene as demo } from "./zombie-restraint-demo.mjs";

const dims = () => dimsForRig("d");
const actor = (z = 0, yaw = 0, clip = "z_idle") =>
  ({ motion: { start: { pos: [0, z], yaw }, segs: [{ t0: 0, clip }] } });
function compile(texts, options = {}) {
  const people = [{ id: "you" }, { id: "lee" }, { id: "dead1", char: { name: "Alex" }, zombie: true, state: options.state }];
  const actors = { you: actor(0, 0, "idle_alert"), lee: actor(4, 0, "idle_alert"), dead1: actor(0.85, Math.PI) };
  if (options.extra) {
    people.push({ id: "dead2", zombie: true });
    actors.dead2 = actor(6);
  }
  if (options.path) actors.dead1.motion.segs.push(options.path);
  const scene = { duration: 20, actors, items: options.items || [] };
  const gaps = [];
  compileSurvival({ scene, world: { prefabs: [] }, people, D: scene.duration, stage: { id: "s01" },
    L: texts.map((text, i) => ({ text, a: i * 3.5, b: i * 3.5 + 3.3 })),
    subjectOf: line => /^You /.test(line.text) ? people[0] : null, gap: (_, g) => gaps.push(g),
    inFight: () => options.fight, isVehBusyAt: () => options.riding });
  return { scene, gaps, clips: actors.dead1.motion.segs.map(s => s.clip) };
}

test("catalog separates the helper from shared recipients and zombie reactions", () => {
  const byName = new Map(clipCatalog().map(c => [c.name, c]));
  assert.equal(ZOMBIE_BOUND_CLIPS.length, 11);
  for (const c of ZOMBIE_BOUND_CLIPS) {
    assert.ok(byName.get(c.name).zombie && !byName.get(c.name).shared);
  }
  for (const id of ["cuffed", "released_back", "bound_kneel", "bound_post", "bound_chair", "bound_lie"]) {
    assert.ok(byName.get(id).shared);
    const a = actor(0, 0, id);
    const track = compileSceneTracks({ duration: 3, actors: { a } }, [["a", { zombie: true }]], dims).get("a");
    assert.equal(evalTrack(track, 1).expr, "dead_snarl");
    assert.equal(evalTrack(track, 1).hands, "claw");
  }
  for (const id of ["cuff_wrists", "uncuff", "escort_walk", "untie"]) {
    assert.ok(!byName.get(id).shared && !byName.get(id).zombie);
  }
});

test("all 11 zombie clips keep both wrists together or only the rail hand anchored", () => {
  for (const { name, dur, kind } of ZOMBIE_BOUND_CLIPS) {
    const a = actor(0, 0, name);
    if (kind === "cycle") Object.assign(a.motion.segs[0], { to: [0, 0.83], arrive: dur });
    const tr = compileSceneTracks({ duration: dur, actors: { a } }, [["a", { zombie: true }]], dims).get("a");
    const poses = Array.from({ length: 61 }, (_, i) => worldJoints(tr, evalTrack(tr, dur * i / 60)));
    if (name.startsWith("z_rail")) {
      assert.ok(poses.every(j => j.haRP.distanceTo(poses[0].haRP) < 0.055), name);
      assert.ok(poses.some(j => j.haLP.z > 0.48), name);
    } else {
      for (const j of poses) {
        const span = j.haLP.distanceTo(j.haRP);
        assert.ok(span > 0.155 && span < 0.19, name + " " + span);
        assert.equal(j.haLP.z < j.chestP.z, name.includes("_back_"), name);
      }
    }
    if (name.endsWith("_bite")) {
      assert.ok(poses.some(j => j.headP.z - poses[0].headP.z > 0.2), name);
      assert.equal(evalTrack(tr, 0.53 * dur).expr, "bite_snap");
      assert.ok(trackEvents(tr).some(e => e.name === "bound_snap"));
    }
  }
});

test("an S3 subject missing from the human resolver gets its own props and movements", () => {
  const { scene, clips } = compile(["The zombie is handcuffed.", "The zombie struggles.",
    "Alex tries to bite.", "Alex claws.", "Alex shuffles forward."]);
  assert.deepEqual(restraintErrors(scene), []);
  assert.equal(scene.items.length, 1);
  assert.equal(scene.items[0].kit.variant, "cuffs");
  assert.deepEqual(scene.actors.dead1.motion.items.map(e => e.to.actor), ["dead1"]);
  assert.deepEqual(scene.actors.you.motion.segs.map(s => s.clip), ["idle_alert"]);
  for (const action of ["stand", "struggle", "bite", "claw", "walk"]) assert.ok(clips.includes("z_bound_" + action));
});

test("rear hold from cast state resists claw cues and preserves the original walking path", () => {
  const path = { t0: 4, clip: "z_wander", to: [2, 1], arrive: 6 };
  const { scene, clips } = compile(["Alex claws at the air.", "Alex walks."],
    { state: "zombie, wrists bound behind his back with rope", path });
  assert.equal(scene.items[0].kit.id, "rope");
  assert.ok(clips.includes("z_bound_back_struggle"));
  assert.equal(path.clip, "z_bound_back_walk");
  assert.deepEqual(path.to, [2, 1]);
  assert.equal(path.arrive, 6);
});

test("a human can cuff and release a zombie even when another human stands closer", () => {
  const items = [{ id: "metal", kit: { id: "cutters_lock", variant: "cuffs" }, at: { actor: "you", hand: "R" } }];
  const { scene, clips, gaps } = compile(["You handcuff the zombie behind its back.", "Alex jerks.",
    "You uncuff Alex.", "Alex claws."], { items });
  assert.deepEqual(gaps, []);
  assert.deepEqual(scene.actors.you.motion.items.map(ev => [ev.act, ev.to.actor]), [["bind", "dead1"], ["unbind", "dead1"]]);
  assert.ok(clips.includes("cuffed_back") && clips.includes("z_bound_back_struggle") && clips.includes("released_back"));
  assert.equal(clips.at(-1), "z_idle");
  assert.equal(scene.actors.lee.motion.segs.length, 1);
});

test("a fixed rail suppresses travel and keeps its own action family", () => {
  const rail = [0.4, 0.96, 0.56];
  const items = [{ id: "cuffs", kit: { id: "cutters_lock", variant: "cuffs" }, at: { actor: "dead1", wrists: true, rail } }];
  const { scene, clips } = compile(["Alex walks.", "Alex claws.", "Alex lunges."], { items });
  assert.ok(clips.includes("z_rail_claw") && clips.includes("z_rail_bite"));
  assert.ok(scene.actors.dead1.motion.segs.every(s => !s.to));
  assert.equal(scene.items.length, 1);
  assert.deepEqual(scene.items[0].at.rail, rail);
});

test("no new restraint on an ambiguous, negated, free, fighting or riding subject", () => {
  const result = compile(["The zombie is handcuffed."], { extra: true });
  assert.equal(result.gaps.length, 1);
  assert.equal(result.scene.items.length, 0);
  for (const [text, opts] of [["Alex is not tied."], ["Alex lunges."], ["Alex opens a drawer."],
    ["Alex is bound.", { fight: true }], ["Alex is cuffed.", { riding: true }]]) {
    const { scene, clips } = compile([text], opts);
    assert.deepEqual(clips, ["z_idle"]);
    assert.equal(scene.items.length, 0);
  }
});

test("compiled demo uses every reaction, preserves the bite face and seeks deterministically", () => {
  const tracks = compileSceneTracks(demo, Object.entries(cast.actors), dims);
  const names = new Set(Object.values(demo.actors).flatMap(a => a.motion.segs.map(s => s.clip)));
  for (const c of ZOMBIE_BOUND_CLIPS) assert.ok(names.has(c.name), c.name);
  for (const [id, tr] of tracks) {
    const t = trackEvents(tr).find(e => e.name === "bound_snap").t + 0.02;
    assert.ok(!demo.actors[id].exprTracks.some(e => e.t0 <= t && t < e.t1));
    const snap = evalTrack(tr, t);
    assert.equal(snap.expr, "bite_snap");
    const before = worldJoints(tr, snap).haLP.toArray();
    evalTrack(tr, 0.2);
    evalTrack(tr, 17.95);
    assert.deepEqual(worldJoints(tr, evalTrack(tr, t)).haLP.toArray(), before);
  }
});

test("non-wrist directions cannot silently attach the default wrist item", () => {
  const { scene, clips, gaps } = compile(["Alex is tied at the ankles."]);
  assert.equal(gaps.length, 1);
  assert.equal(scene.items.length, 0);
  assert.deepEqual(clips, ["z_idle"]);
});

test("a named zombie wins over generic matches and other zombies in the same sentence", () => {
  const { scene, clips } = compile(["Alex is zip-tied.", "Alex snaps at dead2."], { extra: true });
  assert.equal(scene.items.length, 1);
  assert.equal(scene.items[0].kit.id, "zip_tie");
  assert.ok(clips.includes("z_bound_bite"));
  assert.deepEqual(scene.actors.dead2.motion.segs.map(s => s.clip), ["z_idle"]);
});
