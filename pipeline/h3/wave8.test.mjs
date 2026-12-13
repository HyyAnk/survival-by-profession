import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "../../channel/h3/vendor/three.module.js";
import { getClip } from "../../channel/h3/engine/clips/index.js";
import { SWIMMING_CLIPS } from "../../channel/h3/engine/clips/swimming.js";
import { AIRBORNE_CLIPS } from "../../channel/h3/engine/clips/airborne.js";
import { CABIN_CLIPS, CONTEXT_CLIPS } from "../../channel/h3/engine/clips/performances.js";
import { compileTrack, evalTrack, rootAt, worldJoints, compileSceneTracks } from "../../channel/h3/engine/motion-track.js";
import { dimsForRig } from "../../channel/h3/engine/motion-ik.js";
import { sampleClip } from "../../channel/h3/engine/motion.js";
import { prepareVehicles } from "../../channel/h3/engine/vehicle-geo.js";
import { descentMotion, descentAt } from "../../channel/h3/engine/motion-descent.js";
import { createParachutes } from "../../channel/h3/engine/parachute.js";
import { createSwimFx } from "../../channel/h3/engine/swim-fx.js";
import { swimWear } from "../../channel/h3/engine/swim-wear.js";
import { cabinActions, swimSegments } from "./compile/motion-context.mjs";
import { VERBS } from "./compile/lexicon.mjs";

const dims = dimsForRig("d");
const compile = (spec, duration = 10) => compileTrack(spec, { duration, dims, id: "a" });
const config = { open: 2, land: 6, height: 18, drift: [3, -1] };
const figures = new Map([["a", { root: { visible: true } }]]);
const groups = [...SWIMMING_CLIPS, ...AIRBORNE_CLIPS, ...CABIN_CLIPS, ...CONTEXT_CLIPS];

test("a compact scene can deploy a parachute without handwritten segments", () => {
  const scene = { duration: 9, actors: { a: { motion: { parachute: config } } } };
  const track = compileSceneTracks(scene, [["a", {}]], () => dims).get("a");
  assert.equal(evalTrack(track, 3.7).clip, "chute_hang");
  assert.equal(evalTrack(track, 6.5).clip, "chute_land");
  assert.throws(() => descentMotion({ ...config, wind: [0, NaN] }), /descent/);
});

test("wet materials are local to a swimmer and dry again when seeking back", () => {
  const tr = compile({ segs: [{ t0: 0, clip: "idle_alert" }, { t0: 1, clip: "swim_tread", water: 0 }] });
  const source = new T.MeshStandardMaterial({ color: "#bf6f30" });
  const root = new T.Mesh(new T.BoxGeometry(), source);
  const update = swimWear({ root }, { jacket: "#bf6f30" }, tr);
  update(3);
  assert.notEqual(root.material, source);
  assert.ok(root.material.color.r < source.color.r);
  update(0);
  assert.equal(root.material.color.getHex(), source.color.getHex());
  assert.equal(source.color.getHex(), 0xbf6f30);
});

test("77 new names, no replacement of the existing breath or swim clips", () => {
  assert.equal(new Set(groups.map(c => c.name)).size, 77);
  assert.ok(!getClip("catch_breath").performance);
  assert.equal(getClip("swim").floatY, 0.33);
  for (const c of groups) {
    const clip = getClip(c.name);
    assert.equal(clip.label, c.label);
    for (let i = 0; i <= 60; i++) {
      const p = sampleClip(clip, i / 60);
      for (const q of Object.values(p.q)) assert.ok(Math.abs(q.length() - 1) < 1e-5, c.name);
      assert.ok(Object.values(p.n).every(Number.isFinite), c.name);
    }
    if (!clip.cyclic) continue;
    const a = sampleClip(clip, 0), b = sampleClip(clip, 0.99999);
    for (const k in a.q) assert.ok(a.q[k].angleTo(b.q[k]) < 0.002, c.name + " " + k);
  }
});

test("independent actions recover the base and cannot claim the same joint", () => {
  const segs = [{ t0: 0, clip: "swim_tread", water: 0 }];
  const actions = ["signal_help", "scan_horizon"].map(clip => ({ clip, t0: 1, t1: 3 }));
  const a = compile({ segs, actions }), b = compile({ segs });
  const diff = (k, t) => evalTrack(a, t).pose.q[k].angleTo(evalTrack(b, t).pose.q[k]);
  assert.ok(diff("shR", 1.65) > 0.4 && diff("headRot", 1.65) > 0.4);
  assert.ok(diff("hipL", 1.65) < 1e-6 && diff("shR", 3) < 1e-6 && diff("headRot", 3) < 1e-6);
  assert.throws(() => compile({ segs, actions: [...actions, actions[0]] }), /conflict/);
  for (const act of [{ clip: "bogus", t0: 0 }, { clip: "wipe_water", t0: 1, t1: 0.4 }])
    assert.throws(() => compile({ segs, actions: [act] }), /H3 action/);
});

test("wheel contact releases only the moving hand, then returns", async () => {
  const vehicle = "car", seat = "seat_driver";
  const motion = { segs: [{ t0: 0, clip: "sit_drive" }], actions: [{ clip: "drive_shift", t0: 1, t1: 2.5 }],
    ride: [{ vehicle, seat, t0: 0, t1: 4, fade: 0 }],
    reach: ["L", "R"].map(s => ({ t0: 0, t1: 4, limb: "hand" + s, target: { vehicle, point: "wheel_" + s.toLowerCase() } })) };
  const scene = { duration: 4, actors: { a: { motion } }, vehicles: [{ id: vehicle, model: { id: "car", variant: "sedan" },
    path: [{ t: 0, pos: [0, 0] }, { t: 4, pos: [0, 10] }] }] };
  await prepareVehicles(scene, new URL("../../channel/atlas/kit/", import.meta.url).href);
  const tr = compileSceneTracks(scene, [["a", {}]], () => dims).get("a");
  for (let i = 15; i <= 96; i++) {
    const t = i / 30, r = evalTrack(tr, t);
    assert.equal(r.reaching.handL.w, 1);
    if (t > 1.2 && t < 2.3) assert.ok(!r.reaching.handR);
    if (t < 1 || t > 2.5) assert.equal(r.reaching.handR.w, 1);
  }
});

test("custom water depth is scoped to one segment and water FX rewind", () => {
  const segs = [{ t0: 0, clip: "swim_crawl", water: 0.2, to: [0, 3], arrive: 2.5 },
    { t0: 2.5, clip: "swim_glide", water: 0.2, depth: 0.5, to: [0, 6], arrive: 5 }, { t0: 5, clip: "swim_tread", water: 0.2 }];
  const tr = compile({ segs }, 7);
  assert.ok(rootAt(tr, 4).z > 3 && rootAt(tr, 4).y < -1.8);
  assert.equal(getClip("swim_glide").floatY, 1.64);
  assert.ok(worldJoints(tr, evalTrack(tr, 6)).headP.y > 0.2);
  assert.throws(() => compile({ segs: [{ t0: 0, clip: "swim_back" }] }), /water level/);
  assert.throws(() => compile({ segs: [{ ...segs[0], depth: -1 }] }), /Invalid depth/);
  const scene = new T.Scene(), apply = createSwimFx(scene, new Map([["a", tr]]), figures, []);
  const frame = t => { apply(t); return scene.children.map(m => [...m.instanceMatrix.array.slice(0, 16 * m.count)]); };
  const before = frame(4);
  assert.ok(before[1].length > 0);
  frame(6); frame(0);
  assert.deepEqual(frame(4), before);
});

test("both fabric silhouettes seek identically and meet the scene's landing", () => {
  for (const shape of ["round", "wing"]) {
    const p = { ...config, shape, ground: 0.7 }, tr = compile(descentMotion(p));
    const scene = new T.Scene(), update = createParachutes(scene, new Map([["a", tr]]), figures);
    const [pack, cloth, cords] = scene.children[0].children;
    update(1);
    assert.ok(!cloth.visible && pack.visible);
    update(3.5);
    assert.ok(cloth.visible && cords.visible);
    const before = cloth.geometry.attributes.position.array.slice();
    for (let i = 1; i <= 180; i++) {
      const t = i / 30, r = rootAt(tr, t);
      assert.ok(Math.abs(r.y - descentAt(p, t).y) < 1e-5);
      assert.ok(r.y <= rootAt(tr, t - 1 / 30).y + 1e-7);
    }
    update(9);
    assert.ok(!cords.visible && rootAt(tr, 9).x === 3);
    assert.ok(Math.abs(rootAt(tr, 6).y - rootAt(tr, 6.01).y) < 0.001);
    update(3.5);
    assert.deepEqual(cloth.geometry.attributes.position.array, before);
  }
  assert.throws(() => descentMotion({ ...config, land: 2.1 }), /descent/);
  const water = compile(descentMotion({ ...config, landing: "water_land" }));
  assert.equal(evalTrack(water, 8).clip, "swim_tread");
});

test("turning after release leaves the pack and canopy at touchdown", () => {
  const snapshot = turn => {
    const motion = descentMotion(config, { pos: [2, 1], yaw: 0.6 });
    motion.segs.at(-1).yaw = turn;
    const tr = compile(motion);
    const scene = new T.Scene();
    createParachutes(scene, new Map([["a", tr]]), figures)(9.6);
    const [pack, canopy] = scene.children[0].children;
    return { yaw: rootAt(tr, 9.6).yaw, pack: pack.position, rotation: pack.quaternion,
      vertices: canopy.geometry.attributes.position.array };
  };
  const a = snapshot(0.6), b = snapshot(2.1);
  assert.ok(Math.abs(a.yaw - b.yaw) > 1);
  assert.ok(a.pack.distanceTo(b.pack) < 1e-6 && a.rotation.angleTo(b.rotation) < 1e-6);
  assert.deepEqual(a.vertices, b.vertices);
});

test("S3 cues, placement failure, no dry idle at swim end, and ride interval bounds", () => {
  const verb = text => VERBS.find(v => v.re.test(text))?.traversal;
  assert.equal(verb("she swims freestyle"), "swim_crawl");
  assert.equal(verb("he treads water"), "swim_tread");
  const spec = { clip: verb("you swim underwater"), from: [0, 0], to: [0, 2], a: 1, b: 3 };
  assert.ok(swimSegments({ ...spec, prefabs: [] }).error);
  assert.ok(swimSegments({ ...spec, prefabs: [{ type: "water", level: 0, depth: 0.8 }] }).error);
  assert.ok(swimSegments({ ...spec, prefabs: [{ type: "water", size: [2, 2], depth: 3 }] }).error);
  const plan = swimSegments({ ...spec, prefabs: [{ type: "water", level: 0, depth: 3 }] });
  assert.equal(plan.segs.at(-1).clip, "swim_tread");
  assert.equal(plan.segs[0].water, 0);
  const lines = [{ a: 1, text: "You check the left mirror." }, { a: 3, text: "She shifts gears." }];
  const actions = cabinActions({ lines, swerves: [], brakes: [{ t: 5 }], seat: "seat_driver", start: 0, end: 5.7 });
  assert.deepEqual(actions.map(a => a.clip), ["drive_mirror_l", "drive_shift", "drive_brace"]);
  assert.equal(actions.at(-1).t1, 5.7);
});
