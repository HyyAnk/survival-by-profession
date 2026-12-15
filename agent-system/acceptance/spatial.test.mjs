import assert from "node:assert/strict";
import { test } from "node:test";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawnSync } from "node:child_process";
import { parseScript } from "../../pipeline/lib/script.mjs";
import { checkLayout } from "../../pipeline/lib/layout.mjs";
import { analyze } from "../../pipeline/h3/bridge/index.mjs";
import { hash } from "../../pipeline/h3/bridge/packet.mjs";
import { applyBeats } from "../../pipeline/h3/bridge/beats.mjs";
import { floorPlan, setBarriers, shortestRoute } from "../../pipeline/h3/compile/spatial-route.mjs";
import { auditTransfers } from "../../pipeline/h3/compile/spatial-audit.mjs";
import { spatialDirector } from "../../pipeline/h3/compile/spatial.mjs";
import "../../channel/h3/engine/clips/index.js";
import { compileSceneTracks, evalTrack, worldJoints } from "../../channel/h3/engine/motion-track.js";
import { dimsForRig } from "../../channel/h3/engine/motion-ik.js";

const md = `---
story_id: H3-E999
production_method: H3
format: one-video
world: {id: W01}
status: draft
protagonist: {name: Evan, id: you, look: "short brown hair, navy jacket", voice: {sex: M, age: 29}}
supporting:
  - {name: June, id: june, look: "silver ponytail, red coat", voice: {sex: F, age: 57}, loadout: [{day: 0, left: depot_set, source: "Evan hands it over"}]}
props:
  - {id: depot_set, name: "Nell's radio", item: radio.walkie}
building_map: [{place: Dispatch}]
---
### Part 1 · The last name
> DAY 0 · 16:00 · DISPATCH
% CAST · You · June
You have one name left and almost no voice. [HOOK]
YOU (quiet, to JUNE): "Switch with me."
JUNE (soft, to YOU): "Ray?"
For the first time today, nobody answers. [CLIFF]`;
const give = { to: "june", give: "depot_set", fromHand: "R", toHand: "L", start: "giver" };
const beat = { after: "s1_003", seconds: 3.2, actor: "you", visual: "You hand June the radio.", spatial: give };
const notes = { draftHash: hash(md), scenes: [{ n: 1, intent: "June takes the roll call.", beats: [beat] }] };
const parse = () => parseScript(md, { stage: "draft" });
const zones = [{ x0: -5, x1: 5, z0: -4, z1: 4 }];

test("S5 validates actor, named prop and both hands before ingest", async () => {
  const { data } = await analyze(md, { notes });
  const s = data.scenes[0];
  assert.equal(s.reading.find((b) => b.line === "s1_003_a1").role, "handoff");
  assert.deepEqual(s.actions.find((a) => a.line === "s1_003_a1").cues, ["walk", "hand_over"]);
  assert.ok(data.requests.some((r) => r.kind === "interaction" && r.line === "s1_003_a1"));
  const detailed = { ...beat, camera: "detail" };
  const v3 = await analyze(md, { notes: { ...notes, scenes: [{ ...notes.scenes[0], beats: [detailed] }] } });
  assert.equal(v3.data.scenes[0].reading.find((b) => b.role === "handoff").camera, "detail");
  assert.ok(v3.data.requests.some((r) => r.kind === "camera" && r.line === "s1_003_a1"));
  for (const patch of [{ camera: "random" }, { camera: "follow" }, { camera: "detail", spatial: { to: "june" } }])
    assert.throws(() => applyBeats(parse(), [{ n: 1, beats: [{ ...beat, ...patch }] }]), /Invalid direction/);
  for (const patch of [
    { to: "you" },
    { to: "someone" },
    { give: "absent" },
    { fromHand: "A" },
    { mark: "desk" },
    { start: "june" },
  ]) {
    assert.throws(
      () => applyBeats(parse(), [{ n: 1, beats: [{ ...beat, spatial: { ...give, ...patch } }] }]),
      /Invalid direction/,
    );
  }
});

test("route uses multiple corners, respects walls, low openings, locked doors and gaps in the floor", () => {
  const start = [-4, 0],
    end = [4, 0];
  const wall = {
    type: "wall_box",
    pos: [0, 1.5, 0],
    size: [0.2, 3, 8],
    openings: [{ x: 1.8, y: 0, w: 1.4, h: 2.3 }],
  };
  const door = { type: "hinged_door", pos: [0, 0, 1.8], rotY: Math.PI / 2, width: 1.4, state: "open" };
  const plan = () => floorPlan(zones, setBarriers({ prefabs: [wall, door] }, [{ cx: -2, cz: 0, hx: 0.7, hz: 1.2 }]));
  const p = plan(),
    route = shortestRoute(start, [end], p);
  assert.ok(route.length >= 4);
  for (let i = 1; i < route.length; i++) assert.ok(p.clear(route[i - 1], route[i]));
  assert.deepEqual(shortestRoute(start, [end], p), route);
  door.state = "locked";
  assert.equal(shortestRoute(start, [end], plan()), null);
  door.state = "open";
  wall.openings[0].y = 1;
  assert.equal(shortestRoute(start, [end], plan()), null);
  const gap = floorPlan(
    [
      { ...zones[0], x1: -0.05 },
      { ...zones[0], x0: 0.05 },
    ],
    [],
  );
  assert.equal(shortestRoute(start, [end], gap), null);
});

test("paths avoid desks, occupied points and unsupported floor changes", () => {
  const desk = { type: "kit_item", pos: [0, 0, 0], size: [2, 0.8, 0.8], collider: "surface", rotY: Math.PI / 2 };
  const plan = floorPlan(zones, setBarriers({ prefabs: [desk] }, []));
  const route = shortestRoute([-3, 0], [[3, 0]], plan);
  assert.ok(route.some((point) => Math.abs(point[1]) > 1.3));
  assert.equal(plan.contact([-0.7, 0], [0.7, 0]), false);
  const cabinet = { ...desk, id: "cabinet", collider: "solid" };
  const rotated = setBarriers({ prefabs: [cabinet] }, [{ id: "cabinet", cx: 0, cz: 0, hx: 1, hz: 0.4 }]);
  assert.equal(rotated.length, 1);
  assert.ok(rotated[0].z1 > 0.99 && rotated[0].x1 < 0.41);
  assert.equal(floorPlan(zones, [], [[0, 0]]).contact([-0.6, 0], [0.6, 0]), false);
  assert.equal(
    floorPlan(
      [
        { ...zones[0], x1: 0 },
        { ...zones[0], x0: 0, y0: 3 },
      ],
      [],
    ).clear([-3, 0], [3, 0]),
    false,
  );
});

function rehearsal({ occupied = false, seconds = 3, blocked = false } = {}) {
  const actor = (id, hands) => [id, { id, hands, base: "idle_alert" }];
  const people = new Map([
    actor("you", { R: "radio", props: { R: "depot_set" } }),
    actor("june", { L: occupied ? "keys" : null }),
  ]);
  const tr = new Map([...people.keys()].map((id) => [id, { segs: [], look: [], reach: [] }]));
  const gaps = [],
    at = new Map([
      ["you", [-1, 0]],
      ["june", [1, 0]],
    ]);
  const set = {
    zones: new Map([["room", zones[0]]]),
    marks: new Map([["desk", { stand: [-2, 1], face: 0 }]]),
    world: { prefabs: [] },
  };
  const ctx = {
    people,
    tr,
    set,
    at,
    speed: 1.35,
    solids: blocked ? [{ cx: 0, cz: 0, hx: 0.05, hz: 4 }] : [],
    stage: { scene: 1 },
    gap: (_, g) => gaps.push(g),
    busy: new Map([
      ["you", []],
      ["june", []],
    ]),
    vehicleBlock: () => false,
    isVehBusyAt: () => false,
  };
  const line = { id: "a", a: 0, b: seconds, direction: beat };
  const director = spatialDirector(ctx, [line], [{ prop: "depot_set", id: "radio" }]);
  director.direct(line, false);
  return { director, line, tr, at, gaps };
}

test("an impossible exchange cannot move an actor, teleport the item or consume a hand", () => {
  for (const args of [{ occupied: true }, { seconds: 0.4 }, { blocked: true }]) {
    const { director, tr, at, gaps } = rehearsal(args);
    assert.equal(gaps[0].line, "a");
    assert.equal(director.records[0].status, "blocked");
    assert.deepEqual(at.get("you"), [-1, 0]);
    assert.equal(director.reservations.get("depot_set").events.length, 0);
    assert.equal(tr.get("june").reach.length, 0);
  }
});

test("a meeting needs no item and missing participants or marks leave the meeting intact", () => {
  const { director, at, gaps } = rehearsal({ seconds: 0.4 });
  const cue = (id, a, spatial) => director.direct({ id, a, b: a + 2, direction: { actor: "you", spatial } }, false);
  cue("meet", 1, { to: "june" });
  assert.equal(director.records.at(-1).status, "planned");
  assert.deepEqual(at.get("you"), [-0.25, 0]);
  assert.equal(director.reservations.get("depot_set").events.length, 0);
  cue("no-mark", 3, { mark: "unknown" });
  cue("no-actor", 5, { to: "absent" });
  assert.match(gaps.at(-2).what, /Missing floor mark/);
  assert.match(gaps.at(-1).what, /unavailable participant/);
  assert.deepEqual(at.get("you"), [-0.25, 0]);
});

test("two exchanges respect current ownership, then a mark can be reached independently", () => {
  const { director, line, at, gaps } = rehearsal();
  director.direct({ ...line, id: "b", a: 3, b: 5 }, false);
  assert.match(gaps[0].what, /does not hold/);
  director.direct(
    {
      id: "c",
      a: 5,
      b: 7,
      direction: { actor: "june", spatial: { give: "depot_set", to: "you", fromHand: "L", toHand: "R" } },
    },
    false,
  );
  assert.deepEqual(
    director.reservations.get("depot_set").events.map((x) => x.actor),
    ["june", "you"],
  );
  director.direct({ id: "d", a: 7, b: 11, direction: { actor: "you", spatial: { mark: "desk" } } }, false);
  assert.deepEqual(at.get("you"), [-2, 1]);
  assert.equal(gaps.length, 1);
});

function run(cmd, args) {
  const result = spawnSync(cmd, args, { encoding: "utf8", windowsHide: true, timeout: 120000 });
  assert.equal(result.status, 0, result.error?.message ?? result.stderr + result.stdout);
}
const read = (file) => JSON.parse(fs.readFileSync(file));
test("voice → S3 → physical contact and a single object across random seeks", (t) => {
  const real = process.env.H3_SPATIAL_AUDIO === "1";
  const dir = fs.mkdtempSync(path.join(real ? "episodes" : os.tmpdir(), "_h3_demo_spatial-"));
  if (real) t.diagnostic(path.resolve(dir));
  else t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const ep = applyBeats(parse(), notes.scenes);
  const { places, stage, props, loadout, fortify } = checkLayout(ep.front, ep.lines);
  ep.h3 = { places, stage, props, loadout, fortify };
  ep.episode_id = ep.front.story_id;
  fs.writeFileSync(path.join(dir, "episode.json"), JSON.stringify(ep));
  fs.writeFileSync(path.join(dir, "sample.md"), md);
  fs.writeFileSync(path.join(dir, "directions.json"), JSON.stringify(notes, null, 2));
  run(process.execPath, ["pipeline/dialogue-voices.mjs", dir]);
  run("python", ["pipeline/tts.py", dir, ...(real ? ["--engine", "kokoro"] : ["--estimate"])]);
  if (!real)
    run("ffmpeg", [
      "-v",
      "error",
      "-f",
      "lavfi",
      "-i",
      "anullsrc=r=24000:cl=mono",
      "-t",
      "20",
      path.join(dir, "voice/narration.wav"),
    ]);
  run(process.execPath, [
    "pipeline/h3/compile-scene.mjs",
    dir,
    "--stages-only",
    "--sets-local",
    "--no-dressing",
    ...(real ? [] : ["--estimated-ok"]),
  ]);
  const report = read(path.join(dir, "h3/compile_report.json")).stages[0];
  const folder = path.join(dir, "h3/stages", report.id);
  const scene = read(path.join(folder, "scene.json")),
    world = read(path.join(folder, "world.json")),
    cast = read(path.join(folder, "cast.json"));
  const plan = report.spatial[0];
  assert.equal(plan.status, "planned", JSON.stringify(plan));
  assert.deepEqual(scene.compiled.spatial, report.spatial);
  assert.deepEqual(scene.compiled.cinematic, report.cinematic);
  const cut = report.cinematic.find((row) => row.line === plan.line);
  assert.equal(cut.status, "planned", cut.reason);
  assert.equal(cut.reaction, "june");
  assert.deepEqual(
    cut.shots.map((i) => scene.camera.shots[i].cinematic.role),
    ["detail", "reaction"],
  );
  assert.ok(report.framing.closeShare > 0 && report.framing.closeShare <= 0.1);
  assert.equal(report.cam_errors, 0);
  assert.ok(plan.arrive < plan.contact && plan.contact < plan.t1);
  const items = scene.items.filter((x) => x.id === "radio" || x.kit?.id === "radio");
  assert.equal(items.length, 1);
  assert.deepEqual(
    items[0].attach.map((a) => [a.actor, a.hand, a.t]),
    [
      ["you", "R", 0],
      ["june", "L", plan.contact],
    ],
  );
  assert.equal(scene.speech.length, 2);
  assert.ok(
    scene.camera.shots.some(
      (s) => s.t0 <= plan.contact && s.t1 > plan.contact && ["you", "june"].every((id) => s.subjects.includes(id)),
    ),
  );
  const tracks = compileSceneTracks(
    structuredClone(scene),
    Object.entries(cast.actors),
    (_, cfg) => dimsForRig(cfg.rig ?? cast.rig, cfg),
    null,
    world,
  );
  function at(id, t) {
    const track = tracks.get(id);
    return worldJoints(track, evalTrack(track, t));
  }
  const gap = (time) => at("you", time).haRP.distanceTo(at("june", time).haLP);
  const values = [plan.contact, plan.contact + 0.08, plan.contact - 0.06].map(gap);
  t.diagnostic(JSON.stringify({ plan, wristDistances: values }));
  assert.ok(values.every((d) => d < 0.18));
  assert.equal(gap(plan.contact), values[0]);
  assert.equal(plan.wristMetres, +values[0].toFixed(3));
  const broken = structuredClone(scene),
    record = structuredClone(plan);
  broken.items[0].attach.pop();
  for (const shot of broken.camera.shots) shot.subjects = [];
  broken.actors.june.motion.reach = [];
  auditTransfers(broken, cast, world, [record]);
  assert.equal(record.status, "review");
  assert.match(record.reason, /ownership/);
  assert.match(record.reason, /contact shot/);
  assert.match(record.reason, /hand reach/);
  run(process.execPath, ["pipeline/h3/validate.mjs", folder]);
});
