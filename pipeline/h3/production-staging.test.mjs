import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { cameraBake, tableAt, resolveKitCamera } from "../../channel/h3/engine/camera-kit.js";
import { createWorldColliders } from "../../channel/h3/engine/colliders.js";
import { nearbySolids } from "../../channel/h3/engine/contact-shells.js";
import { backgroundCast } from "./compile/cast-notes.mjs";
import {
  blockCoaches,
  stagingFor,
  coachPath,
  fitCoachGround,
  reframeCuts,
  clearRoadside,
} from "./compile/coach-blocking.mjs";
import { soundCues } from "./compile/sound-cues.mjs";
import { mix } from "./mix-tracks.mjs";
import { readWav } from "../lib/pauses.mjs";
import { CHANNEL_DIR } from "../lib/common.mjs";

test("camera setup and playback match a full 10 Hz bake, including a late entrance and reverse seeks", () => {
  const shots = [
    { frame: { on: "a", from: 30, size: 2.2 }, t0: 0, t1: 20, follow: "still" },
    { frame: { on: ["a", "b"], size: 4.1 }, t0: 20, t1: 26.35, follow: "pan" },
    { frame: { on: "a", from: 40, size: 2.4 }, t0: 26.35, t1: 30.02, follow: "track" },
  ];
  const poses = (t, rows, i) => {
    rows.a[i] = t < 1.05 ? null : [t, 0, t, 1.5, 0, 0];
    rows.b[i] = [1, t, 1, 1.45, t, 0];
  };
  const rows = { a: [], b: [] };
  for (let i = 0; i <= 301; i++) poses(Math.min(30.02, i / 10), rows, i);
  let count = 0;
  const bake = cameraBake(["a", "b"], 30.02, (t, r, i) => {
    count++;
    poses(t, r, i);
  });
  const full = tableAt(rows, 10);
  assert.deepEqual(bake.at("b", 15.78), full("b", 15.78));
  const play = bake.finish(shots, 50);
  const setup = count;
  assert.ok(setup < 140);
  for (const shot of shots)
    for (let i = 170; i >= 0; i--) {
      const t = shot.t0 + ((shot.t1 - shot.t0) * i) / 170;
      assert.deepEqual(resolveKitCamera(shot, t, play, 50), resolveKitCamera(shot, t, full, 50));
    }
  assert.equal(count, setup);
});

test("nearby city boxes match the full scan across cell edges, moves and deletion", () => {
  const scene = createWorldColliders();
  scene.setDoor("gate", [0, 0, 0], 2, 2, 0.1, 0);
  for (let i = 0; i < 1800; i++)
    scene.setObb("city:" + i, [(i % 60) * 4 - 120, 1, Math.floor(i / 60) * 5 - 75], [1 + (i % 4), 1, 1.6], i / 13);
  scene.setBox("desk", [1, 1, 1], [2, 2, 1]);
  const check = (x, z, reach) => {
    const root = { x, z };
    assert.deepEqual(nearbySolids(scene, root, reach), nearbySolids({ map: new Map(scene.map) }, root, reach));
  };
  for (const x of [-8.01, -8, -0.01, 0, 0.01, 7.999, 8, 8.01, 20])
    for (const reach of [0.4, 1.75, 2, 4.2]) check(x, -x, reach);
  scene.setDoor("gate", [0, 0, 0], 2, 2, 0.1, 1);
  scene.setObb("city:1", [0, 1, 0], [1, 1, 1], 0.4);
  check(0, 0, 1.75);
  scene.map.delete("desk");
  check(0, 0, 1.75);
  scene.setBox("desk", [0, 0, 0], [1, 1, 1]);
  check(0, 0, 1.75);
  assert.ok(scene.map.candidates({ x: 0, z: 0 }, 1.75).length < 100);
});

test("a new story revision or invalid bar cannot inherit physical staging", () => {
  const ep = { bridge: { sha256: "current" }, lines: [{ kind: "bar", id: "b", scene: 1 }] };
  const plan = { bridge: "current", scenes: [{ bar: "b", exterior: true }] };
  assert.deepEqual(stagingFor(ep, null), {});
  assert.equal(stagingFor(ep, plan)[1].exterior, true);
  assert.throws(() => stagingFor(ep, { ...plan, bridge: "stale" }), /matching/);
  assert.throws(() => stagingFor(ep, { ...plan, scenes: [{ bar: "c" }] }), /Unknown/);
  assert.throws(() => stagingFor(ep, { ...plan, scenes: [{ bar: "b" }, { bar: "b" }] }), /duplicate/);
});

test("a screening correction reframes the exact shot before QA without moving the edit", () => {
  const first = { t0: 0, t1: 3, frame: { on: "a" } };
  const shot = { t0: 3, t1: 7, frame: { vehicle: "bus1" }, intent: "vehicle", move: { from: 30 } };
  const scene = { actors: { a: {}, b: {} }, camera: { shots: [first, shot] } };
  const cut = { at: 3, on: ["a", "b"], from: 115, size: 3, height: 2 };
  reframeCuts(scene, [cut]);
  assert.deepEqual(shot.frame, { on: ["a", "b"], from: 115, size: 3, height: 2 });
  assert.deepEqual(shot.subjects, ["a", "b"]);
  assert.equal(shot.move, undefined);
  assert.deepEqual([first.frame.on, shot.t0, shot.t1, shot.intent], ["a", 3, 7, "observe"]);
  assert.throws(() => reframeCuts(scene, [{ ...cut, at: 3.01 }]), /Unknown/);
  assert.throws(() => reframeCuts(scene, [cut, cut]), /duplicate/);
  assert.throws(() => reframeCuts(scene, [{ ...cut, on: "c" }]), /subject/);
  assert.throws(() => reframeCuts(scene, [{ ...cut, size: 0 }]), /framing/);
});

test("coach departs on the spoken cue and only carries its named driver", async () => {
  const path = [{ pos: [3, 4] }, { at: "a", pos: [3, 4], stop: true }, { at: "end", pos: [3, 15] }];
  const L = [{ id: "a", a: 5 }];
  assert.throws(() => coachPath(path, [], 8), /Invalid/);
  assert.throws(() => coachPath(path, L, 4), /Invalid/);
  const tr = new Map([
    ["mara", {}],
    ["you", {}],
  ]);
  const spec = {
    coaches: [{ driver: "mara", path }],
    L,
    D: 8,
    people: [{ id: "you" }, { id: "mara" }],
    tr,
    at: new Map(),
    prepare: async () => {},
    point: () => ({ x: 3, z: 4 }),
    onVehicles: () => {},
  };
  const result = await blockCoaches(spec);
  assert.deepEqual(
    result.vehicles[0].path.map((p) => p.t),
    [0, 5, 8],
  );
  assert.equal(result.riders.size, 1);
  assert.equal(tr.get("mara").ride[0].seat, "seat_driver");
  assert.equal(tr.get("you").ride, undefined);
  await assert.rejects(() => blockCoaches({ ...spec, coaches: [{ driver: "missing", path }] }), /driver/);
});

test("open crossing removes generated roadside scenery but keeps props and rejects Atlas sets", () => {
  const ids = [
    "street_asphalt",
    "lamp_arm_-5",
    "lamp_glow_5",
    "lamp_pole_5",
    "st_leaf_1",
    "st_trunk_1",
    "lamp_hero",
    "steps_stairs",
  ];
  const world = { prefabs: ids.map((id) => ({ id })) };
  assert.throws(() => clearRoadside({ ...world, city: {} }), /local street/);
  assert.throws(() => clearRoadside({ prefabs: [] }), /local street/);
  clearRoadside(world);
  assert.deepEqual(
    world.prefabs.map((p) => p.id),
    ["street_asphalt", "lamp_hero", "steps_stairs"],
  );
});

test("a coach approach extends a local road without moving the street or modifying atlas ground", () => {
  const plane = { id: "street_asphalt", type: "floor_plane", pos: [0, 0, 0], size: [30, 16] };
  const world = { prefabs: [plane] };
  const plan = [{ path: [{ pos: [-9, 45] }, { pos: [-9, 23] }] }];
  fitCoachGround({ ...world, city: {} }, plan);
  assert.deepEqual(plane.size, [30, 16]);
  fitCoachGround(world, plan);
  assert.deepEqual(plane.size, [31, 60]);
  assert.deepEqual(plane.pos, [-0.5, 0, 22]);
});

test("background movement follows narration without overfilling the spawn area", () => {
  const spec = {
    kind: "living",
    count: 8,
    box: [0, 0, 3, 2],
    route: [
      { to: [1, 2], pace: "walk" },
      { at: "a", to: [1, 9], pace: "jog" },
    ],
  };
  const [group] = backgroundCast([spec], 50, [{ id: "a", a: 11.25 }]);
  assert.equal(group.wardrobe, "civilian");
  assert.equal(backgroundCast([{ ...spec, kind: "zombie", route: [{ to: [1,2], pace: "z_wander" }] }], 50, [])[0].wardrobe, undefined);
  assert.equal(group.targets[1].t, 11.25);
  assert.equal(group.count, 8);
  assert.throws(() => backgroundCast([{ ...spec, count: 30 }], 50, []), /Invalid background group/);
  assert.throws(() => backgroundCast([spec], 50, []), /Invalid background cue/);
});

test("cues follow the last spoken word and reject missing sounds or timing", () => {
  const effect = { name: "bell", line: "a", offset: -0.2, length: 2, level: -26 };
  const library = [{ id: "bell", type: "sfx", file: "bell.wav" }],
    lines = [{ id: "a", a: 0.3, b: 2 }];
  const [cue] = soundCues([effect], lines, 3, library);
  assert.equal(cue.at, 1.8);
  assert.equal(cue.length, 1.2);
  assert.throws(() => soundCues([effect], [], 3, library), /Unresolved/);
  assert.throws(() => soundCues([effect], lines, 3, []), /Unresolved/);
  assert.throws(() => soundCues([effect], lines, 1, library), /outside/);
});

test("a single delayed sound survives the complete FFmpeg mix and stops on time", (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sbp-sound-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const output = path.join(dir, "mix.wav");
  mix(
    [{ file: path.join(CHANNEL_DIR, "audio/sfx/el/crowd-surge.mp3"), at: 0.6, length: 2.6, level: -29 }],
    5.312,
    output,
  );
  const wav = readWav(output);
  assert.equal(wav.sr, 48000);
  assert.ok(Math.abs(wav.x.length / wav.sr - 5.312) < 0.002);
  assert.ok(wav.x.subarray(0, 24000).every((v) => v === 0));
  assert.ok(wav.x.subarray(28800).some((v) => Math.abs(v) > 0.001));
});
